# lepau · Giro!

Jogo de perguntas em português para 2 a 6 pessoas, com treino individual. Funciona em HTML, CSS e JavaScript, sem instalação de pacotes. Cada partida tem 12 desafios, dois seguidos de cada um dos seis temas. O máximo é de 900 pontos.

## Publicação no GitHub Pages

O jogo está na raiz deste repositório. Para ativar o GitHub Pages, abra **Settings → Pages**. Em **Build and deployment**, selecione **Deploy from a branch**, escolha **main** e **/(root)** e clique em **Save**.

Após a publicação, acesse [opaulofelipe.github.io/lepau/](https://opaulofelipe.github.io/lepau/). Use **Treinar sozinho** para jogar sem configurar o Firebase. Mantenha as pastas `js`, `assets` e `bancos` ao lado de `index.html` e `style.css`.

O arquivo principal usa módulos e arquivos JSON. Para testar a pasta no computador antes de publicar, abra o terminal dentro dela e execute `python3 -m http.server 8000 --bind 127.0.0.1`. Acesse [localhost na porta 8000](http://127.0.0.1:8000/). Para jogar direto de um arquivo, use a versão avulsa de treino distribuída separadamente.

## Como ativar os 12 desafios nas salas online

O treino individual já usa 12 desafios. Para atualizar o multiplayer, faça o procedimento uma vez.

1. Abra as [regras do Realtime Database](https://console.firebase.google.com/project/cinemabattle-6ecc7/database/cinemabattle-6ecc7-default-rtdb/rules) e copie o conteúdo atual. Guarde uma cópia.
2. Cole as regras na [ferramenta de atualização do Giro](https://opaulofelipe.github.io/lepau/firebase/Combinar-regras.html) e clique em **Preparar 12 desafios**. Ela reconhece a versão anterior do bloco `giro` e mantém os demais jogos. Se encontrar personalizações nesse bloco, interrompe a combinação para revisão.
3. Confira o resultado, use **Copiar tudo**, cole no mesmo editor do Firebase e clique em **Publicar**.
4. Recarregue o jogo e crie outra sala. O aviso **12 desafios · 2 por tema** confirma o novo formato. Salas criadas com a versão anterior mantêm nove desafios e 600 pontos, inclusive nas revanches.

## Primeira configuração online

O arquivo `js/firebase-config.js` já usa a configuração Web do seu jogo Linha do Tempo no projeto **cinemabattle-6ecc7**. O Giro salva as salas em `giro/CODIGO` no Realtime Database. Os demais jogos usam seus próprios caminhos. Não é necessário alterar as regras do Cloud Firestore.

1. Em [Authentication → Método de login](https://console.firebase.google.com/project/cinemabattle-6ecc7/authentication/providers), confira se o provedor **Anônimo** está ativado.
2. Em [Realtime Database → Regras](https://console.firebase.google.com/project/cinemabattle-6ecc7/database/cinemabattle-6ecc7-default-rtdb/rules), confirme o banco **cinemabattle-6ecc7-default-rtdb**. Se o link abrir a visão geral, [selecione a instância](https://console.firebase.google.com/project/cinemabattle-6ecc7/database) e depois a aba **Regras**. Guarde uma cópia das regras atuais antes de publicar.
3. Se usa apenas as regras originais do Linha do Tempo, copie o conteúdo inteiro de `firebase/database.rules.json` que inclui os blocos `quando` e `giro`. O primeiro foi copiado do repositório do Linha do Tempo.
4. Se já houver alterações ou outros jogos no Realtime Database, abra `firebase/Combinar-regras.html` no computador. Cole o JSON atual e use **Preparar 12 desafios**. Essa página funciona localmente. Confira os blocos listados e use **Copiar tudo**. Se preferir integrar manualmente, adicione apenas a propriedade `giro` dentro de `rules`, ao lado dos blocos existentes, com a vírgula necessária entre as propriedades.
5. Cole o resultado completo no editor do **Realtime Database**, confira e clique em **Publicar**. O envio dos arquivos ao GitHub, por si só, não modifica o banco.

As permissões concedidas em um caminho superior do Realtime Database se estendem aos caminhos inferiores. Se a raiz permite leitura ou escrita geral, revise essas permissões antes de usar o jogo. A ferramenta de combinação avisa quando encontra uma regra geral que requer revisão. Não coloque senhas, contas de serviço ou chaves privadas nos arquivos do site.

## Teste com amigos

Abra o site em dois aparelhos ou em uma janela normal e outra anônima. Abas comuns no mesmo perfil podem ter a mesma identidade. No primeiro aparelho, informe um nome e crie a sala. Clique em **Convidar** ou compartilhe o código de seis caracteres. No segundo, use outro nome, digite o código e entre. O anfitrião inicia a partida quando houver pelo menos duas pessoas.

Todos recebem os mesmos enunciados e as mesmas opções. Há três segundos de preparação antes de cada cronômetro. A resposta confirmada não pode ser trocada. A revelação ocorre quando todos terminam ou o tempo expira. Quem não enviou nada recebe zero. A ordenação também salva as mudanças durante a rodada, conforme a tabela abaixo.

| Desafio | Tempo por item | Pontuação |
|---|---:|---|
| Ano × 2 | 40 s | 100 para o mais próximo. Em empate pela menor diferença, 50 para cada um dos empatados. O cálculo considera a passagem de 1 a.C. para 1 d.C. sem ano zero. No treino, perca um ponto por ano de erro até chegar a zero. |
| Lugar × 2 | 90 s | 100 até 300 km de distância. A pontuação decresce até zero a 3.000 km. Se ao menos dois responderem e todos zerarem, o mais próximo recebe 30 pontos, inclusive em empate. |
| Ordem × 2 | 60 s | 20 por posição correta. Arraste pela alça ou use as setas. Ao terminar o tempo, vale a última ordem recebida pelo banco para aquele desafio, mesmo sem confirmar. |
| Biologia × 2 | 30 s | 50 por acerto. A resposta vem com uma explicação. |
| Cinema × 2 | 45 s | Digite o título do filme ou escolha uma sugestão. Cada acerto vale 50 pontos. Após 15 s, aparece o ano. Após 30 s, aparece a direção. |
| Música × 2 | 30 s | 50 por acerto. Identifique o intérprete da gravação pelo trecho escrito do refrão. |

No globo, arraste para girar e toque para marcar. Use a pinça, a roda do mouse ou os botões de zoom. **Mapa** alterna para uma projeção plana. Com o teclado, foque o globo, use as setas e pressione Enter para escolher o centro. Na revelação, toque no palpite de cada pessoa para localizá-lo. Na ordenação, abra o palpite de cada jogador para ver a sequência enviada.

O anfitrião avança após cada revelação. Se ele não avançar em 20 segundos, os outros também poderão avançar. Se cair a conexão, volte pelo mesmo navegador e use **Voltar à sala** ou o código. A partida segue durante a ausência. Uma identidade anônima nova não recupera a vaga de outra pessoa.

No final, o placar mostra os pontos por tema. Empates no total têm vitória compartilhada. **Revanche** retorna ao lobby com os participantes e zera os pontos. O anfitrião pode remover jogadores no lobby. **Encerrar sala** apaga a sala e os palpites do banco. Apenas fechar a aba mantém a sala para permitir a retomada.

## Atualizar os conteúdos

Para ampliar Biologia e Música, duplique um objeto do arquivo desejado, mantendo a vírgula entre objetos, e altere os campos. Use um `id` único, uma `resposta` correta e três `alternativas` incorretas diferentes. O jogo embaralha as quatro opções, inclusive a correta. Em Música, escolha alternativas que não tenham gravado a mesma canção. Os arquivos usam JSON UTF-8 sem comentários.

| Arquivo | Conteúdo |
|---|---|
| `bancos/biologia.json` | 64 questões em oito temas, cada uma com `pergunta`, `tema` e `explicacao`. |
| `bancos/musicas.json` | 64 canções com `musica` e `trecho`. |
| `bancos/cinema-pt.json` | 100 títulos e pistas em português, associados à chave formada pelo título do CSV, uma barra vertical e o ano. O catálogo completo inclui filmes com pistas em inglês. |

Os outros quatro bancos vêm, preferencialmente, dos seus projetos publicados. As cópias no pacote funcionam como reserva caso um endereço falhe. Para alterar uma questão compartilhada, edite o arquivo original no respectivo repositório. Após a publicação, abra uma nova página do Giro para recarregar os bancos.

| Origem | Cópia de reserva | Itens na entrega |
|---|---|---:|
| [Linha do Tempo](https://opaulofelipe.github.io/linhadotempo/eventos.json) | `bancos/eventos.json` | 40 |
| [GeoGame](https://opaulofelipe.github.io/geogame/locations.json) | `bancos/locations.json` | 300 |
| [Ordene](https://opaulofelipe.github.io/ordene/respostas.json) | `bancos/respostas.json` | 120 |
| [CinemaBattle](https://opaulofelipe.github.io/CinemaBattle/filmes.csv) | `bancos/filmes.csv` | 2.825 |

No lobby, o anfitrião escolhe entre o conjunto de cinema em português e o catálogo completo. Para incluir um filme na seleção em português, mantenha o registro no CSV e acrescente a pista traduzida ao JSON. A seleção completa usa as pistas em português quando disponíveis.

O campo de cinema pesquisa o catálogo inteiro pelo título do CSV e pelas traduções cadastradas. Toque em uma sugestão ou use as setas e Enter. Também vale digitar o título completo sem escolher uma sugestão. A correção ignora maiúsculas, acentos, espaços e pontuação. Para filmes homônimos, a sugestão inclui o ano da versão escolhida. Toque em **Confirmar** para enviar.

O navegador compara o palpite com o título e envia apenas o resultado da rodada de cinema. Na revelação, cada pessoa vê o próprio palpite e se os demais acertaram, erraram ou deixaram de responder.

O histórico de sorteios fica no navegador de quem cria a partida. Os desafios são sorteados sem reposição até esgotar cada banco. Cada catálogo de cinema tem seu próprio histórico. Com 64 itens e duas questões por partida, Biologia e Música rendem 32 partidas por ciclo. Se o armazenamento local for bloqueado, apagado ou trocado, o histórico pode recomeçar.

## Limites e créditos

As regras restringem a gravação de palpites ao dono da vaga e liberam a leitura do conjunto após a revelação. O código e os bancos de questões são públicos. O anfitrião sorteia as questões, e o navegador calcula o placar. Este é um jogo casual entre amigos. Quem inspeciona os dados do cliente pode consultar gabaritos. Uma competição com prêmios exigiria validação independente no servidor.

O globo utiliza contornos de países do [Natural Earth, 1:110m](https://www.naturalearthdata.com/), simplificados para exibição num jogo. Fotos e cartazes são carregados de terceiros quando disponíveis. As pistas textuais e o mapa continuam funcionando se as imagens falharem. O link da imagem na revelação leva à ficha de autoria e licença no Wikimedia Commons. Os cartazes usam os caminhos de imagem do catálogo CinemaBattle no TMDB. Os créditos das gravações são exibidos na revelação. As fontes Bricolage Grotesque e DM Sans acompanham suas licenças OFL na pasta `assets`.

Referências técnicas • [Autenticação anônima](https://firebase.google.com/docs/auth/web/anonymous-auth) · [Regras do Realtime Database](https://firebase.google.com/docs/database/security/core-syntax) · [Dados e horário do servidor](https://firebase.google.com/docs/database/web/offline-capabilities) · [GitHub Pages](https://docs.github.com/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

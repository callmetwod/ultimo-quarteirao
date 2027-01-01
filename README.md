# Último Quarteirão

Jogo de sobrevivência zumbi 3D, em terceira ou primeira pessoa, feito para o celular. A proposta é ser pé no chão:
pouco recurso, peso e espaço de verdade, e uma mordida significa o fim.

**[Jogar no celular](https://ultimo-quarteirao.d4vidmenezes.workers.dev/)**

|                                         |                                                |
| --------------------------------------- | ---------------------------------------------- |
| ![Zumbis na rua](docs/prints/rua.jpg)   | ![Geladeira aberta](docs/prints/geladeira.jpg) |
| ![Dentro de casa](docs/prints/casa.jpg) | ![Mapa do bairro](docs/prints/mapa.jpg)        |

## O que já tem

- Bairro brasileiro: muro e portão, grade na janela, laje, caixa d'água, mercadinho, bar e orelhão
- Geladeira e armários abrem e mostram os itens; os de vidro e as prateleiras mostram sempre
- Casas com sala, cozinha, quarto e banheiro, além de mercado, escola e delegacia
- Câmera no ombro que não vê através da parede, ou primeira pessoa (troca na pausa)
- Menu inicial e mini tutorial na primeira partida
- Arma comprida nas costas (com bandoleira ou mochila), pistola e faca na cintura
- Mira no centro da tela, com tiro na cabeça
- Cozinha com receitas
- Roupa protege por parte do corpo: a mordida pode pegar onde não tem pano
- Inventário em grade, com peso: o que está com você de um lado, o que está no móvel do outro
- Mapa de memória: o personagem lembra o bairro mais ou menos, e só fica exato depois de passar lá
- Construção de armadilha, alarme de latas, barricada, estacas, porteira e tapume, vendo a peça antes de montar
- Zumbis que enxergam, escutam, arrombam portas e agarram
- Mordida sem cura, fôlego, sangramento, fome e sede
- Tábuas, lençóis e móveis para fortificar um abrigo e tapar a visão dos zumbis
- Barulho contínuo (martelar, arrastar móvel) atrai arrombamento; silêncio faz desistirem
- Sons de zumbis, passos, portas e madeira
- Mapa de 320 × 320 m: bairro, vila, roça com sítios e milharais, celeiro e a Venda do Seu Bento
- Dona Cida e Seu Bento, os mesmos dos vídeos, moram no mapa; se morrerem pros zumbis, levantam com a mesma roupa
- Opções de gráfico: sombras, mato, distância de visão e nitidez
- Na troca, cada item mostra quanto vale
- Mundo desenhado em blocos, com menos detalhe de longe ([como funciona](docs/OTIMIZACAO.md))
- Ciclo de dia e noite, instalável como app (PWA)
- Partida salva automaticamente no aparelho; morrer apaga o save
- Sobreviventes amigáveis e hostis, reputação e troca em grade; a aparência não entrega quem é hostil
- Pistola e espingarda, mapa com mercado, farmácia, delegacia, escola, posto, oficina e arredores, chuva
- Menu de pausa com volume, sensibilidade e modo da câmera
- Ferimentos (arranhão, corte, pé torcido), sono e som ambiente
- Armas que quebram, comida que estraga, água da chuva e fogão
- Casa base, armadilhas, conserto de barricadas e peças e gerador com luz e geladeira

### Dificuldade e criação (beta 0.20)

- Pouca coisa nos móveis e nada pra comer em casa: tem que sair.
- Lençol e moletom rasgam na mão; jeans e cargo só com faca.
- Duas tiras de pano viram atadura. Outras receitas vêm de livros: delegacia (silenciador de
  garrafa), posto de saúde (kit médico) e a Venda do Seu Bento (água filtrada e fervida).
- Recordes com nome no aparelho e um ranking mundial (`src/worker.js`, banco D1). Cada aparelho tem
  uma linha, com a melhor partida. É um placar de brincadeira: dá pra trapacear.
- Botões **1** e **2** sacam a arma das costas e a da cintura (teclas 1 e 2 no computador).

### Hordas, volta e vozes (beta 0.21)

- **Horda** nas noites de dia par: vem de um lado, sabe onde você está e derruba porta, janela e tapume.
  Perto do rádio, o locutor avisa no fim da tarde; longe dele, o personagem percebe.
- **Cada dia cobra mais:** fome e sede caem mais rápido e a mordida dá menos tempo.
- **Você volta:** quem morre fica andando pelo bairro com as suas coisas. Derrube pra recuperar.
- **Vozes** no rádio e nos vizinhos ([como são feitas](docs/VOZES.md)).
- **Rastros dos vídeos:** bilhetes e objetos aparecem no mapa conforme os episódios vão ao ar.
- **Dona Cida muda com os vídeos:** de casa pra venda, com a faixa no braço e depois a febre, na data de cada
  episódio (`CIDA_STAGES`, em `survivors.js`).
- No carregamento, um minijogo de tiro na cabeça; com o celular em pé, a câmera fica mais afastada.

### Acontecimentos (beta 0.23)

O jogo é sandbox, sem final: a graça é ver até que dia dá pra aguentar. Cada partida sorteia os seus (`events.js`):

- **Luz e água da rua acabam** num dia que ninguém sabe. Até lá a geladeira conserva, a casa fica clara à noite e
  uma em cada três torneiras corre. Depois, só gerador e barril, que tem fim e só enche com chuva.
- **Alarme de carro:** puxa os zumbis pra onde o carro está. Pode abrir caminho ou cair do seu lado.
- **Helicóptero** (do dia 3 em diante): roda em cima de você e atrai tudo. Escondido, ele te perde de vista.
- **Caixa do exército** (do dia 2 em diante): item bom, marcado na bússola e no mapa. O tombo faz barulho, e
  às vezes mais gente viu cair.

**Aviso de erro:** quando o jogo quebra, ele manda a versão, a mensagem, o ponto do código e o navegador pro
Worker (tabela `errors`). Não vai nome, recorde nem nada da partida.

### Tudo com voz, instalação e números (beta 0.24)

- **Dublado do começo ao fim:** Seu Bento narra a abertura e o tutorial; rádio e vizinhos falam sempre com voz.
- **Convite pra instalar** na primeira visita pelo celular, com o passo a passo do aparelho (`install.js`).
  Quem abre por dentro do TikTok ou do Instagram é levado pro navegador, que é onde dá pra instalar.
- **Acessos por dia** (`visits.js`, tabela `visits`): um número sorteado por aparelho, o tipo de aparelho, de onde
  veio, partidas, tempo jogado e maior dia. Sem nome e sem ligação com o ranking. `?de=tiktok` no link marca a
  origem. O painel (`/painel`) só abre com chave.
- **Central de testes:** no link da dev, `?teste` abre a lista e `?teste=horda` vai direto (`test.js`).

## Controles

| Ação              | Toque           | Teclado         |
| ----------------- | --------------- | --------------- |
| Andar             | Joystick        | `W` `A` `S` `D` |
| Câmera            | Arrastar a tela | Setas           |
| Atacar / Empurrar | Botões          | `Espaço` / `F`  |
| Usar / Largar     | Botões          | `E` / `G`       |
| Mochila           | Botão           | `I`             |
| Pausa             | Botão           | `P` / `Esc`     |

## Rodando localmente

Não há etapa de build. Sirva a pasta `public`:

```bash
npx wrangler dev          # ou: python3 -m http.server -d public
```

## Estrutura

```
public/
  index.html
  css/           style.css (base) e ui.css (menus, controles e painéis)
  js/            scripts na ordem em que o index.html carrega
    chunks.js    blocos do mapa, nível de detalhe e colisão por células
    outer.js     área nova do mapa: bairro novo, vila, roça e a venda
    craft.js     rasgar, criar e livros
    records.js   recordes e ranking mundial
    intro.js     minijogo do carregamento e cena de abertura
    horde.js     hordas das noites pares
    events.js    acontecimentos sorteados, luz e água da rua
    errors.js    aviso automático de erro
    test.js      central de testes, só no link do dev com ?teste
    install.js   convite pra instalar
    visits.js    contador de acessos
    painel.js    painel de acessos (painel.html)
    ghost.js     o personagem que morreu volta como zumbi, com o mesmo rosto, roupa e mochila
    marks.js     rastros dos vídeos no mapa, por data
    radio.js     rádio, legendas e vozes
  icons/
  sounds/        efeitos CC0 e vozes (sounds/voz)
src/             Worker (ranking, aviso de erro e acessos) e o esquema do banco
docs/            prints e notas técnicas
wrangler.jsonc   deploy no Cloudflare Workers (site, Worker e banco D1)
```

## Tecnologias

JavaScript puro, [Three.js](https://threejs.org/) r128, Web Audio API, Cloudflare Workers e D1.

## Fluxo de trabalho

- `main`: versão estável, publicada automaticamente
- `dev`: novidades em teste, que só vão para a `main` depois de aprovadas
- Código formatado com [Prettier](https://prettier.io/): `npx prettier@3 --write "public/**/*.{js,css,html}"`
- Commits no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/)

## Próximos passos

Veja o [ROADMAP](ROADMAP.md).

## Créditos

Veja [CREDITS.md](CREDITS.md).

## Licença

Código sob a [licença MIT](LICENSE). Os efeitos sonoros são CC0 e as vozes foram geradas no ElevenLabs
(ver créditos).

---

Desenvolvido com auxílio de IA (Claude).

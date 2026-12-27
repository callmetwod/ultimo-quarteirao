# Vozes do jogo

Geradas no ElevenLabs (modelo `eleven_v4`, português). Ficam em `public/sounds/voz/`, mono 64 kbps.
O efeito de rádio PX (voz mais grossa e lenta, estática, chiado do botão e bipe) é aplicado pelo jogo
(`pxRadio`, em `radio.js`), não pelo arquivo: gravar a voz limpa.

| Arquivo | Quem | Voz (voice_id) | Fala |
| --- | --- | --- | --- |
| `radio1` | Rádio | Morais, da biblioteca (`Pm9Aa0heahVsOV1pyv8B`) | Atenção... esta é uma mensagem gravada. Permaneça em casa e aguarde. |
| `radio2` | Rádio | idem | Se alguém ainda escuta isso: ferva a água antes de beber. |
| `radio3` | Rádio | idem | Eles seguem barulho. Gerador ligado é sino de igreja. |
| `radio4` | Rádio | idem | Vi fumaça pros lados do bairro de baixo. Se for gente, cuidado. |
| `radio5` | Rádio | idem | Quem for mordido... não esconda. |
| `radio6` | Rádio | idem | O Seu Bento ainda troca mercadoria, lá pro lado da roça, a oeste. |
| `radio7` | Rádio | idem | Atenção: um bando grande se movendo. Hoje à noite, tranquem tudo. |
| `radio8` | Rádio | idem | Tem um helicóptero rodando o bairro. Entra em casa e fica quieto, que o barulho chama eles. |
| `radio9` | Rádio | idem | Atenção: o exército largou uma caixa de suprimentos. Quem for buscar, não vai achando que está sozinho. |
| `radio10` | Rádio | idem | A usina parou. Não tem mais luz no bairro. |
| `cida` | Dona Cida | Edna, da biblioteca (`FrCDCQwye0euHmliGxP9`) | Ô, menino! Fecha essa porta. Toma, leva essa marmita. |
| `cida2` | Dona Cida (a partir do ep. 2) | idem | Meu remédio de pressão ficou lá em casa... Cê busca pra mim? |
| `cida3` | Dona Cida (a partir do ep. 3) | idem | Tem um Fusca ali fora. É só a febre, menino. Já passa. |
| `bento` | Seu Bento | Seu Bento - velho mineiro (2), criada por nós (`65vAgHyyAj0R1m6ufd9A`) | Chega mais, uai. Aqui é na troca. Fiado só amanhã. |
| `abre1` | Rádio, na abertura | Milton Berger, da biblioteca (`tgNw6tiDA4uX31lHaLu8`) | Belo Horizonte está um caos. Não saiam de casa. Repito: não saiam de casa! |
| `abre2` a `abre4` | Seu Bento, narrando a abertura | `65vAgHyyAj0R1m6ufd9A` | O texto de cada tomada (`SHOTS`, em `intro.js`) |
| `tut1` a `tut6` | Seu Bento, no tutorial | idem | Os passos (`STEPS`, em `guide.js`), ditos do jeito dele |
| `galpao` | Seu Bento, na primeira dica | idem | Acha o galpão: lá tem martelo e prego. |
| `radio11` a `radio16` | Rádio | Milton Berger | As outras dicas de `RADIO`, em `radio.js` |
| `radio17` | Rádio | Milton Berger | Viram um conhecido seu andando feito um deles. Ainda tá com a mochila nas costas. |
| `ele1` a `ele3` | Vizinhos | Wesley Pinheiro, da biblioteca (`QSVsrNX0l9F1lo09N6DO`) | Calma, não fui mordido... / Larga tudo aí! / Tá maluco?!... |
| `ela1` a `ela3` | Vizinhas | Roberta, da biblioteca (`RGymW84CSmfVugnA5tvA`) | As mesmas, no feminino |

## Como adicionar uma fala

1. Gerar o áudio (várias falas da mesma voz numa geração só, com `[long pause]` entre elas, e cortar depois).
2. Salvar em `public/sounds/voz/nome.mp3`.
3. Acertar o volume médio em uns -19 dB, igual às outras.
4. Incluir o nome em `VOICE_FILES` (`public/js/audio.js`) e a legenda em `VOICES` (`public/js/radio.js`).

A legenda precisa ser igual ao texto do jogo, com as aspas. Fala sem áudio continua aparecendo só em texto.

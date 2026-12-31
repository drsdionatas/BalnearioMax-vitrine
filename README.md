<p align="center"><a href="https://drsdionatas.github.io/BalnearioMax-vitrine/"><img src="img/og.jpg" alt="Balneário Max: piloto de rosto pintado numa moto com sidecar, com os prédios da orla ao fundo" width="820"></a></p>

# Balneário Max

Jogo 3D de moto com sidecar numa Balneário Camboriú do futuro, coberta de areia. São 1.900 metros de praia em 60 segundos, com a tempestade atrás. Roda no navegador do celular ou do computador.

- **Conhecer e ver o trailer:** https://drsdionatas.github.io/BalnearioMax-vitrine/
- **Jogar direto:** https://drsdionatas.github.io/BalnearioMax-vitrine/jogar/

## Controles

| | Celular | Teclado |
| --- | --- | --- |
| Virar | arraste do lado esquerdo | A e D ou setas |
| Nitro | botão vermelho | Espaço, W ou seta para cima |
| Frear | botão Freio | S ou seta para baixo |
| Pausar | botão no alto | Esc |

A moto acelera sozinha. Os galões vermelhos enchem o nitro.

## Gráficos

O modo Automática ajusta a resolução ao aparelho. Se travar, use Leve. O motor 3D foi escrito para este jogo em JavaScript e WebGL 2, sem bibliotecas: sombras suaves, oclusão de ambiente, reflexo planar, refração, luz volumétrica, profundidade de campo, desfoque de movimento e bloom. O "ray tracing" é feito sobre a própria imagem (sombras de contato e um rebote de luz), não pela placa de vídeo.

O som é gerado na hora pelo navegador.

## Pastas

| Pasta | O que tem |
| --- | --- |
| `jogar/` | o jogo |
| `ferramentas/piloto/` | programas que esculpem o piloto, a torcida e geram as texturas |
| `ferramentas/trailer/` | roteiro, câmera e trilha do trailer |
| `video/` | trailer deitado, versão em pé para status e story, e o vídeo da capa |
| `site/`, `img/` | a página de apresentação |

Para refazer o piloto, rode dentro de `ferramentas/piloto/`: `python3 bake.py`, `body.py`, `povo.py`, `amb.py` e, por último, `export.py`. Pede numpy, scipy, scikit-image e OpenCV.

## Trailer

Trinta segundos filmados quadro a quadro pelo motor do jogo. Música, motores e impactos são gerados por programa. A narração usa voz sintética e não imita nenhuma pessoa real.

## Rodar no seu computador

```
python3 -m http.server 8000
```

Rode o comando na pasta do projeto e abra http://localhost:8000. Abrir o arquivo direto, sem servidor, não funciona.

## Avisos

Lugar, piloto e corrida são ficção. O jogo não tem ligação com a Prefeitura de Balneário Camboriú nem com filmes ou marcas.

Fotos de cascalho (CC0Textures, Gravel04) e grama (linolafett) usadas na textura da areia: CC0. Fontes Big Shoulders e Roboto: SIL Open Font (textos em `site/`).

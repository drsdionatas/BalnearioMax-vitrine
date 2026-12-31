# Como o trailer foi feito

Dentro desta pasta:

```
python3 filme.py 1280 720 deitado roteiro.json todas
python3 filme.py 900 1600 pe roteiro.json todas
python3 trilha.py
python3 montagem.py h trailer.mp4
python3 montagem.py v balneario-max-status.mp4
```

Pede ffmpeg, Playwright e Python com numpy, scipy, numba, OpenCV e Pillow, além da fonte Big Shoulders (`BigShoulders-Bold.ttf`, licença SIL) nesta pasta.

- `roteiro.json`: cenas, câmera, zoom e velocidade do tempo.
- `diretor.js`: move a câmera e controla a câmera lenta.
- `voz/`: narração com voz sintética, que não imita nenhuma pessoa real.

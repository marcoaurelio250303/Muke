# Muke App

App web simples para registrar treinos e pesos usados por dia, pensado para uso em celular Android como PWA.

## Funcionalidades

- Cadastro de treino
- Cadastro de exercícios dentro do treino
- Campo para nome, séries, repetições e imagem do exercício
- Registro do dia
- Seleção do treino do dia
- Campo para digitar o peso em kg usado
- Armazenamento local no navegador

## Como abrir

1. Abra o arquivo `index.html` no navegador, ou
2. Rode um servidor local com qualquer ferramenta de sua preferência e acesse a página

Exemplo:

```bash
python -m http.server 4173
```

Depois abra:

```text
http://localhost:4173
```

## Instalar no Android

- Abra a página no navegador do Android
- Use a opção "Adicionar à tela inicial" ou "Instalar aplicativo"
- O app funciona como uma Progressive Web App (PWA)

## Arquivos principais

- `index.html` - estrutura da interface
- `styles.css` - estilos do app
- `app.js` - lógica de cadastro e armazenamento
- `manifest.webmanifest` - configuração para instalação em celular
- `sw.js` - service worker para PWA

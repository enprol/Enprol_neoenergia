# Arquitetura — NEOENERGIA

Decidido em 02/12/2026 (Fernando): a NEOENERGIA tem **página e repositório próprios**, fora do sistema da INFRA.
Isso substitui a decisão D1 do plano de multicontrato da INFRA ("um sistema, contrato como configuração").
O que daquele plano continua valendo foi trazido para cá (ver §4).

## 1. Por que separado
- A INFRA está em produção, com uso diário; nada do que se faz para a NEOENERGIA pode arriscar o que já funciona.
- A NEOENERGIA nasce sem DESP, SPS, CTD, SGPD, SEI, RGV e Laudo Origem: começar limpo é mais simples que desligar.
- Ritmo próprio de publicação.

**Custo assumido:** correção feita num lado não chega sozinha ao outro. Por isso toda peça copiada da INFRA fica
registrada em `ORIGEM-DO-CODIGO.md` com o commit de origem; ao corrigir algo lá, dá para saber o que trazer.

## 2. Como nasce: enxuto, peça por peça
Cada aba entra quando for usada, na ordem do trabalho: **Campo** → Cadastro Documental → Técnica → Laudo
(Caderno de Preços no nível do contrato). Da INFRA vêm só os motores, adaptados:

| Peça | Vem de (INFRA) | Quando |
|---|---|---|
| Ficha de celular (PWA offline, fotos, GPS, assinatura) | `app-html/campo.html` | agora (Campo) |
| Carimbo de foto / UTM / leitura de coordenada | `app-html/campo.html`, `src/js/130` | agora |
| Servidor de arquivos + base em disco | `servidor-cadastros/` | quando o Campo for enviar ao escritório |
| Motor de PDF (`DOCPDF`) e papel timbrado | `src/js/097`, `src/js/131` | Cadastro Documental / Laudo |
| Gerador de mapas | `src/js/131`, `src/js/181` | Técnica / Laudo |
| Mesa de Desenho (planta e memorial) | `src/js/110` | Técnica |

## 3. Onde fica cada coisa
| O quê | Onde |
|---|---|
| Código | este repositório (público) |
| Dados confidenciais do contrato (TR, contrato, contatos) | `_privado/` (fora do git) e, quando existir, a pasta de configuração da base |
| Cadastros, fotos, arquivos | base do servidor: `Z:\#Banco_de_dados_Neoenergia` (definida em 02/12/2026; equivale ao `Z:\INFRA I\#Banco_de_dados_CADASTROS` da INFRA; hoje vazia; gravar lá só com OK) |
| App para as máquinas | GitHub Pages deste repositório (`https://enprol.github.io/Enprol_neoenergia/`); a ficha de celular em `/campo/` |

## 4. Regras trazidas do plano da INFRA
- **Identificação:** obra (LT) → trecho/município → número da propriedade. Não existe SPS nem lote.
- **Sem Nº Laudo Origem.**
- **Data da visita** obrigatória e separada da data do documento; visitas como lista (cada ida a campo é uma entrada).
- **Histórico append-only** por cadastro (valor antigo e novo dos campos-chave, quem, quando, aparelho).
- **Origem de todo arquivo** (nome original, hash, tamanho, data do arquivo, data de entrada, quem, aparelho, fonte,
  derivado de quê). Nome guardado = hash.
- Uma propriedade pode ter **vários laudos** (servidão, danos, complementar) e cada produto tem **situação de aprovação**.
- A inferência estatística mora no **Caderno de Preços** (por região homogênea, versões aprovadas), não no laudo.

## 5. Pendências de decisão
1. Servidor: próprio (outra porta) ou o mesmo da INFRA servindo duas bases. Recomendado: próprio.
2. ~~Pasta da base no Z:~~ definida: `Z:\#Banco_de_dados_Neoenergia`. Falta a estrutura interna (espelhar a da INFRA: `CADASTROS`, `CONFIG`, `BACKUP`, `LIXEIRA`…).
3. Formato do código da propriedade (quando a NEOENERGIA definir).

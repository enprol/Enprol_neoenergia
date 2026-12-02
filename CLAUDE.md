# Sistema de Cadastros ENPROL / NEOENERGIA — instruções para o Claude

Qualquer conta ou sessão nova começa por aqui. Depois: `CONTEXTO.md` (estado atual, curto).

## O que é
Sistema de cadastros do contrato NEOENERGIA (servidão administrativa de linhas de transmissão).
Repositório **próprio**, separado do sistema da INFRA (`Documents\Pagina Infra`, repo `enprol/infra`).
Mesma empresa, mesmo jeito de trabalhar (campo → cadastro documental → técnica → laudo), mesmo papel timbrado.

## Regras que não mudam
- **Repositório público.** Nunca gravar aqui: Termo de Referência/Especificação Técnica, número ou valor do contrato,
  dados de propriedades, nomes, CPF, RG, telefones, fotos reais, KML de imóvel. Isso fica em `_privado/` (fora do git)
  ou na base do servidor. Exemplo e teste: só dados fictícios.
- **Sem push, sem apagar nada e sem gravar na base do servidor (`Z:\#Banco_de_dados_Neoenergia`) sem OK explícito do Fernando.** Mostrar os comandos de git antes.
- **Nada de "Nº Laudo Origem"** neste sistema, em nenhuma tela, campo, rota ou relatório.
- **Rastreabilidade em tudo:** todo arquivo que entra (foto, KML, shapefile, documento) guarda nome original, hash, data,
  quem, aparelho e de onde veio. Nome do arquivo guardado = hash; o nome original fica no registro.
- **Data da visita** é dado obrigatório de toda vistoria e nunca se confunde com a data do documento.
- **Histórico só cresce** (append-only): nada é sobrescrito sem deixar o valor anterior registrado.
- Peça copiada do sistema da INFRA → registrar em `docs/ORIGEM-DO-CODIGO.md` (arquivo de lá, commit, o que mudou).
  Não copiar o que é da INFRA (DESP 1/2/3, SPS, CTD, SGPD, SEI, RGV, Laudo Origem).
- Forma de PDF: mesmo padrão do manual da INFRA (`Pagina Infra/docs/MANUAL-PADRAO-DE-DOCUMENTO.md`) até haver o daqui.
- Ferramentas da máquina: Node 24; Python só para conferência (`py`); shell perde `\` em heredoc (usar Edit).
- Idioma: português do Brasil.

## Ao terminar
- `CONTEXTO.md`: reescrever só o que mudou no estado (≤ 8 KB).
- Commit local com mensagem detalhada. Push só com OK.

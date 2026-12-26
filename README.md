# Linha do rebaixamento
 
**Com quantos pontos, em cada rodada, um time do Brasileirão já podia respirar? E com quantos já estava condenado?**
 
Esta página compara até três campanhas da Série A, de 2006 a 2026, com o histórico de quem caiu e de quem se salvou.
 
![Botafogo de 2026 e Fluminense de 2009 no gráfico, com as zonas de rebaixamento](docs/previa.png)
 
**[Abrir a página](https://SEU-USUARIO.github.io/SEU-REPOSITORIO/)**
 
## O que o histórico conta
 
- **46 pontos sempre bastaram.** Em 20 edições, de 2006 a 2025, ninguém caiu em campo com essa pontuação final. Com 38 ou menos, ninguém escapou.
- **O Fluminense de 2009 voltou do fundo.** Na 28ª rodada tinha 22 pontos e 97% de chance de queda. Terminou com 46 e ficou.
- **O Botafogo de 2026 fez o contrário.** Em seis rodadas teve uma pontuação com a qual ninguém havia caído. Caiu com 43.
- **O Corinthians de 2007 parecia seguro.** Da 4ª rodada em diante, a chance de queda nunca chegou a 25%. Caiu com 44.
 
## O que dá para fazer
 
- Comparar times diferentes ou o mesmo time em anos diferentes.
- Passar o mouse ou o dedo pelo gráfico e ver, em cada rodada, o jogo, os pontos e a chance de queda. No teclado, use as setas.
- Escolher quais edições entram no cálculo.
- Copiar um link que já abre na comparação escolhida.
- Baixar o gráfico em PNG.
 
## Como ler as zonas
 
| Zona | O que significa | De onde vem |
|---|---|---|
| Verde forte | Ninguém caiu com essa pontuação ou mais | Histórico |
| Verde claro | Menos de 25% caíram | Estimativa |
| Branco | Entre 25% e 75% caíram | Estimativa |
| Vermelho claro | Mais de 75% caíram | Estimativa |
| Vermelho forte | Ninguém se salvou com essa pontuação ou menos | Histórico |
 
Nas primeiras rodadas faltam algumas zonas, porque ainda não há pontuação que separe quem caiu de quem ficou.
 
## Como a conta é feita
 
**Zonas fortes.** Em cada rodada, a página procura a menor pontuação acima de todos os rebaixados e a maior abaixo de todos os que se salvaram.
 
**Chance de queda.** Há poucos times com cada pontuação exata, então a porcentagem crua oscila muito. Por isso a página ajusta uma curva logística por rodada, com os pontos de todos os times. As linhas de 25% e 75% saem dessa curva.
 
**O quanto dá para confiar.** Para testar a curva, cada ano foi previsto só com os outros 19, da 8ª à 37ª rodada:
 
| Chance prevista | Média prevista | Caíram de fato |
|---|---|---|
| Menos de 10% | 2% | 2% |
| 10% a 25% | 16% | 19% |
| 25% a 40% | 31% | 33% |
| 40% a 60% | 49% | 47% |
| 60% a 75% | 67% | 59% |
| 75% a 90% | 82% | 83% |
| 90% ou mais | 97% | 97% |
 
**O que a chance não sabe.** Ela só olha os pontos e a rodada. Não considera os jogos que faltam, os adversários nem a tabela daquele ano. É uma leitura do passado, não uma previsão.
 
### Critérios
 
- Jogos adiados contam na rodada original, não na data em que foram disputados.
- Valem os pontos ganhos em campo, sem as punições do tribunal.
- A Portuguesa de 2013 fica fora do cálculo, porque fez 48 pontos e só caiu por perder 4 no STJD. Uma opção na página a inclui.
- 2026 também fica fora, para ser comparado com o que veio antes. Outra opção o inclui.
 
## Rodar no computador
 
A página lê arquivos JSON, por isso não funciona com dois cliques no `index.html`. Na pasta do projeto, rode:
 
```bash
python3 -m http.server
```
 
Depois abra `http://localhost:8000`.
 
## Publicar no GitHub Pages
 
1. Envie os arquivos com o `index.html` na raiz do repositório.
2. Em **Settings > Pages**, escolha **Deploy from a branch**, a branch `main` e a pasta `/ (root)`.
3. Troque o endereço no começo deste README pelo da sua página.
 
Não há etapa de build nem dependência externa.
 
## Arquivos
 
```
index.html      estrutura da página
estilo.css      aparência
app.js          cálculo, placar e gráfico
dados.json      resultados de todos os jogos
clubes.json     sigla, cores e nome do arquivo de escudo
escudos/        imagens dos clubes (opcional)
fontes/         fontes Saira e Saira Extra Condensed
docs/           imagem deste README
```
 
## Atualizar os dados
 
Cada temporada fica em `dados.json`, dentro de `temporadas`:
 
```json
"2027": {
  "times": ["Athletico-PR", "Atlético-MG", "..."],
  "rebaixados": ["...", "...", "...", "..."],
  "jogos": [
    [[0, 1, 2, 1]]
  ]
}
```
 
- `jogos` tem uma lista por rodada, 38 ao todo.
- Cada jogo é `[mandante, visitante, gols do mandante, gols do visitante]`. Os dois primeiros números são a posição do time em `times`, a partir do zero. No exemplo, Athletico-PR 2 x 1 Atlético-MG.
- `obs` é opcional e guarda uma observação por time, como uma perda de pontos.
- Inclua só temporadas encerradas, porque a lista de rebaixados entra no cálculo.
- Um clube estreante precisa também de uma entrada em `clubes.json`.
 
## Escudos
 
Sem imagem, a página mostra um selo com a sigla e as cores do clube. Para usar um escudo, ponha o arquivo em `escudos/`, em SVG ou PNG. No PNG, 256 x 256 com fundo transparente é um bom tamanho. Os nomes esperados estão em [`escudos/LEIA-ME.txt`](escudos/LEIA-ME.txt).
 
Os escudos são marcas dos respectivos clubes e não acompanham este projeto.
 
## Créditos
 
- Resultados: [adaoduque/Brasileirao_Dataset](https://github.com/adaoduque/Brasileirao_Dataset), sob licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br). Aqui eles foram convertidos para JSON, com os nomes dos clubes acentuados e a lista de rebaixados acrescentada. Os placares de 2018 a 2025 foram conferidos com os do [openfootball](https://github.com/openfootball/south-america).
- Fontes: [Saira](https://fonts.google.com/specimen/Saira) e [Saira Extra Condensed](https://fonts.google.com/specimen/Saira+Extra+Condensed), sob a SIL Open Font License (texto em `fontes/LICENCA.txt`).
 
Projeto independente, sem vínculo com a CBF nem com os clubes.
/* ═══════════════════════════════════════════════════════════════════════
   regras.js — A FONTE ÚNICA DA MATEMÁTICA E DAS LISTAS FECHADAS
   Ressonância RPG, edição 26.1.

   Script CLÁSSICO de propósito: a Câmara de Eco e o Criador de Ficha
   carregam este MESMO arquivo, do mesmo jeito. Se virasse módulo ES, a
   ordem de execução quebraria a câmara (módulo roda depois de script
   comum), e aí existiriam duas fontes de número — que é exatamente o que
   este arquivo existe pra impedir.

   Tudo fica em window.RSS.R. O window.RSS.REGRAS antigo continua valendo,
   apontando pra cá, pra ficha.js da câmara não precisar mudar.

   ⚠ OS `id` SÃO CHAVE DE PERSISTÊNCIA. Mudar um id quebra toda ficha já
   salva. Pra renomear, muda só o `nome` — nunca o `id`. É por isso que a
   Classe Perito ainda tem id "andarilho".
   ═══════════════════════════════════════════════════════════════════════ */
window.RSS = window.RSS || {};
(function(){
"use strict";
/* ═══════════════════════════════════════════════════════════════════════
   regras.js — A FONTE ÚNICA DA MATEMÁTICA E DAS LISTAS FECHADAS
   Ressonância RPG, edição 26.1.

   Nenhum outro arquivo deste projeto inventa número nem lista. Mudou a
   regra no livro? Muda aqui, e a interface inteira acompanha.

   ⚠ OS `id` SÃO CHAVE DE PERSISTÊNCIA. Mudar um `id` quebra toda ficha já
   salva. Pra renomear qualquer coisa, muda só o `nome` — nunca o `id`.
   É por isso que a classe Perito ainda tem id "andarilho".
   ═══════════════════════════════════════════════════════════════════════ */
const EDICAO = "26.4";

/* ───────────────────────── atributos e derivados ───────────────────── */
const ATRIBUTOS = [
  { id:"FOR",   nome:"Força",         cor:"#ff9057" },
  { id:"DES",   nome:"Destreza",      cor:"#7ddc96" },
  { id:"CON",   nome:"Constituição",  cor:"#ff5a7a" },
  { id:"INT",   nome:"Inteligência",  cor:"#bb8cff" },
  { id:"CARGA", nome:"Carga",         cor:"#56d6ea" },
  { id:"CAR",   nome:"Carisma",       cor:"#ffc857" },
];

const PONTOS_ATRIBUTO_CRIACAO = 34;
const ATRIBUTO_MIN = 1;
const ATRIBUTO_TETO_BASE = 20;

/* 26.3 — Tier de Mesa. 0: poder forte · 1: raro e fraco · 2: não existe.
   Nos Tiers 1 e 2: 24 pontos e o Teto Humano (8 na criação, 9 no Nível 5, 10 no 10).
   No Tier 1 a Carga tem teto 2. No Tier 2 a Carga se chama Vontade. */
const TIERS = [
  { id:0, nome:"Tier 0", resumo:"O sobrenatural existe e é forte. A campanha padrão." },
  { id:1, nome:"Tier 1", resumo:"O sobrenatural existe, raro e fraco. Lobisomem no vilarejo, baralho amaldiçoado." },
  { id:2, nome:"Tier 2", resumo:"O sobrenatural não existe, ou é farsa. Zumbi, roubo, crime, pós-apocalipse." },
];
const PONTOS_ATRIBUTO_TIER_BAIXO = 24;
const tierDe = f => Math.max(0, Math.min(2, +((f && f.tier) || 0)));
const tetoHumano = (nivel = 1) => Math.min(10, 8 + (nivel >= 5 ? 1 : 0) + (nivel >= 10 ? 1 : 0));

/** Teto de atributo: 20 na criação, +3 a cada 3 Níveis, num atributo só.
    Nos Tiers 1 e 2 é o Teto Humano (e a Carga, no Tier 1, fica em 2). */
const tetoAtributo = (vezesEstourado = 0, tier = 0, nivel = 1, attrId = null) => {
  if (tier >= 1) return (tier === 1 && attrId === "CARGA") ? 2 : tetoHumano(nivel);
  return ATRIBUTO_TETO_BASE + vezesEstourado * 3;
};
const nomeDoAtributo = (id, tier = 0) =>
  (tier === 2 && id === "CARGA") ? "Vontade" : (ATRIBUTOS.find(x => x.id === id) || {}).nome;

const somaAtributos = a =>
  ATRIBUTOS.reduce((s, { id }) => s + (a[id] || 0), 0);

/* Vida do Bastião é a única que olha o Nível: +2 por Nível, acumulativo. */
/* 26.2: Vida = 20 + CON × 3. O Nível NÃO entra. Bastião ganha +5 uma vez. */
const vidaMaxima = (a, classeId = null, nivel = 1) =>
  20 + a.CON * 3 + (classeId === "bastiao" ? 5 : 0);

/* Ressonante soma +2 DEPOIS da fórmula. */
const reservaMaxima = (a, classeId = null) =>
  (a.INT + a.CARGA) * 2 + (classeId === "ressonante" ? 2 : 0);

const limitePorAcao   = a => a.CARGA;
const estouroMaximo   = a => Math.ceil(a.CARGA / 2);
const defesaPassiva   = a => 10 + a.CON;
const defesaAtiva     = (a, carga) => defesaPassiva(a) + carga;
const pesoMaximo      = (a, mochilas = 0) => a.FOR * 2 + mochilas;
const reducaoDeDano   = a => Math.floor(a.CON / 2);
const iniciativa      = a => `1d20 + ${a.DES}`;
/* 26.2 — combate */
const desvio          = a => a.DES;
const ataqueCorpo     = a => a.FOR;
const ataqueDistancia = a => a.DES;
const ARMAS = [
  { id:"desarmado", nome:"Desarmado",            bonus:0 },
  { id:"faca",      nome:"Faca ou improvisada",  bonus:1 },
  { id:"espada",    nome:"Espada ou pistola",    bonus:3 },
  { id:"pesada",    nome:"Arma pesada ou rifle", bonus:5 },
];
/* 26.3: quem tem a Trilha Canalização: cada 1 de Carga vale +2 no FÍSICO. Nunca no Eco.
   (o 2º argumento ainda aceita a classe antiga "canalizador", pra ficha não migrada) */
const valorDaCarga = (carga, classeOuTrilha, fisico, trilhaId = null) =>
  carga * (fisico && (trilhaId === "canalizacao" || classeOuTrilha === "canalizador") ? 2 : 1);

/** Fadiga igual ao atributo Carga = Debilitado na hora, sem teste. */
const fadigaParaDebilitar = a => a.CARGA;

/* ───────────────────────── orçamentos ──────────────────────────────── */
const pontosDeConcepcao = nivel => 2 + nivel;

/* ── progressão de nível (livro, p.15) ──────────────────────────────
   "Nível 1: 34 pontos de atributo · 2 Pontos de Perícia da Origem + os da
    Classe · 3 Pontos de Concepção.
    Nível 2 a 20: +2 pontos de atributo · +1 Ponto de Perícia ·
    +1 Ponto de Concepção, a cada nível."

   Os três orçamentos sobem com o Nível. A Concepção já subia (2 + nível);
   atributo e perícia estavam travados no valor do Nível 1 — uma ficha de
   Nível 5 mostrava 34 pontos como se fosse de Nível 1. */
const pontosDeAtributo = (nivel = 1, tier = 0) =>
  (tier >= 1 ? PONTOS_ATRIBUTO_TIER_BAIXO : PONTOS_ATRIBUTO_CRIACAO) + 2 * (Math.max(1, nivel) - 1);

/* 26.2: 2 da Origem + 2 da Classe no Nível 1, e +2 por nível depois. */
/* 26.3: Ritualista e Comum começam com 4 da Classe e ganham +1 extra por nível. */
const pontosDePericia = (nivel = 1, pontosDaClasse = 2, extraPorNivel = 0) =>
  PONTOS_PERICIA_DA_ORIGEM + pontosDaClasse + (2 + extraPorNivel) * (Math.max(1, nivel) - 1);
/* 26.2: perícia é um número de 0 a 10; o máximo é Nível + 2. */
const periciaMaxima = nivel => Math.min(10, Math.max(1, nivel) + 2);
/* 26.3: o Ponto de Trilha saiu. O Rank 3+ custa o Limite de Carga. Fica só pra ficha antiga. */
const pontosDeTrilha    = nivel => 1 + Math.floor(nivel / 4);
const tetoDeLastro      = rankDeTrilha => 2 + Math.max(0, rankDeTrilha - 1);
/* 26.3: Lastros = 2 no Nível 1, +1 a cada 5 níveis. Ponto de Lastro guarda até 3. */
const maxLastros = (nivel = 1) => 2 + Math.floor(Math.max(1, nivel) / 5);
const FOLEGO_MAX = 3;

/** Carga para repartir entre Acerto e Dano — o Custo Base sai de DENTRO. */
const cargaParaRepartir = (a, custoBase) => limitePorAcao(a) - custoBase;

/** Teto absoluto: nenhuma Aplicação de Eco passa de 6 de Dano Base. */
const TETO_DANO_BASE_ECO = 6;

/* ───────────────────────── perícias ────────────────────────────────── */
const GRAUS = [
  { id:"destreinado",  nome:"Destreinado",  custo:0,  bonus:0 },
  { id:"treinado",     nome:"Treinado",     custo:1,  bonus:2 },
  { id:"adepto",       nome:"Adepto",       custo:3,  bonus:3 },
  { id:"especialista", nome:"Especialista", custo:6,  bonus:4 },
  { id:"mestre",       nome:"Mestre",       custo:10, bonus:5 },
];

/** Custo ACUMULADO: subir de grau paga só a diferença. */
const custoDoGrau = (de, para) => GRAUS[para].custo - GRAUS[de].custo;

/** O Nível não dá bônus — só limita até que grau dá pra comprar. */
const grauMaximoPorNivel = nivel =>
  nivel >= 16 ? 4 : nivel >= 11 ? 3 : nivel >= 6 ? 2 : 1;

const PERICIAS = [
  { id:"atletismo",     nome:"Atletismo",     attr:"FOR",   cobre:"Correr, saltar, escalar, nadar sob esforço, forçar portas" },
  { id:"luta",          nome:"Luta",          attr:"FOR",   cobre:"Combate corpo a corpo: soma no ataque" },
  { id:"acrobacia",     nome:"Acrobacia",     attr:"DES",   cobre:"Equilíbrio, esquiva acrobática, contorcionismo" },
  { id:"furtividade",   nome:"Furtividade",   attr:"DES",   cobre:"Esconder-se, mover-se sem ser notado" },
  { id:"pontaria",      nome:"Pontaria",      attr:"DES",   cobre:"Ataque à distância: soma no ataque" },
  { id:"fortitude",     nome:"Fortitude",     attr:"CON",   cobre:"Resistir veneno, doença, exaustão, fome" },
  { id:"sobrevivencia", nome:"Sobrevivência", attr:"CON",   cobre:"Orientar-se, rastrear, aguentar condições adversas" },
  { id:"investigacao",  nome:"Investigação",  attr:"INT",   cobre:"Examinar pistas, deduzir, achar detalhes escondidos" },
  { id:"ocultismo",     nome:"Ocultismo",     attr:"INT",   cobre:"Conhecimento sobre Ressonância, Ecos, Pactos, lore" },
  { id:"tatica",        nome:"Tática",        attr:"INT",   cobre:"Ler um combate, prever movimento, planejar cerco" },
  { id:"percepcao",     nome:"Percepção",     attr:"INT",   cobre:"Notar o que está fora do lugar, sentir Ressonância ao redor" },
  { id:"concentracao",  nome:"Concentração",  attr:"CARGA", cobre:"Manter um efeito sob pressão, resistir a ser interrompido" },
  { id:"diplomacia",    nome:"Diplomacia",    attr:"CAR",   cobre:"Negociar, persuadir, pedir favor" },
  { id:"enganacao",     nome:"Enganação",     attr:"CAR",   cobre:"Mentir, blefar, disfarçar intenção" },
  { id:"intimidacao",   nome:"Intimidação",   attr:"CAR",   cobre:"Ameaçar, impor presença, forçar reação por medo" },
  /* 26.2 — perícias de poder */
  { id:"transformacao", nome:"Transformação", attr:"CON",   cobre:"Mudar o corpo, adaptar, virar outra forma", poder:true },
  { id:"projecao",      nome:"Projeção",      attr:"INT",   cobre:"Atirar o poder: fogo, raio, energia", poder:true },
  { id:"controle",      nome:"Controle",      attr:"INT",   cobre:"Prender, mover, segurar com o poder", poder:true },
  { id:"protecao",      nome:"Proteção",      attr:"CON",   cobre:"Escudo, pele dura, aguentar com o poder", poder:true },
  { id:"sentido",       nome:"Sentido",       attr:"INT",   cobre:"Perceber, rastrear e sentir com o poder", poder:true },
];

/* 26.2: o valor guardado já é o número que soma. */
const bonusDePericia = (a, pericia, valor) =>
  (a[pericia.attr] || 0) + (valor || 0);

/* ───────────────────────── classes ─────────────────────────────────── */
const CLASSES = [
  {
    id:"bastiao", nome:"Bastião",
    pergunta:"Encosta, aguenta e bate.",
    foco:"Força, Constituição, Destreza",
    pontosPericia:2,
    bonus:"+5 de Vida, uma vez, e +1 nos ataques físicos.",
    nivel1:"Fôlego de Combate — 1×/combate, ação bônus, recupera 2 × Constituição de Vida.",
    nivel5:"Golpe Decisivo — 1×/combate, gasta a Ação Principal inteira para causar Dano em dobro no próximo Acerto que conectar.",
  },
  {
    id:"ressonante", nome:"Ressonante",
    pergunta:"Canaliza o Eco, com o maior leque de opções.",
    foco:"Inteligência, Carga",
    pontosPericia:2, bonusCarga:1,
    bonus:"+2 na Reserva Máxima (somados depois da fórmula) e o atributo Carga começa 1 ponto acima do normal.",
    nivel1:"Estudo do Eco — 1 Ação identifica o Vetor/tipo de Eco de um alvo observado.",
    nivel5:"Segunda Canalização — 1×/combate investe Carga em duas rolagens diferentes na mesma rodada, cada uma com o Limite por Ação inteiro.",
  },
  {
    // ⚠ id "andarilho" é chave de persistência. O nome mudou pra Perito no 26.1; o id NÃO muda.
    id:"andarilho", nome:"Perito (saiu na 26.2)", removida:true,
    pergunta:"Resolve sem bater: investiga, convence, contorna.",
    foco:"Destreza, Carisma, Inteligência",
    pontosPericia:6,
    bonus:"2 dos Pontos de Perícia só gastam em perícias de Carisma ou Inteligência; vantagem em testes de percepção sobre presença de Devaneio.",
    nivel1:"Leitura de Cena — 1×/cena, pede ao Mestre uma pista extra sobre o ambiente ou um NPC.",
    nivel5:"Contato — possui um NPC recorrente acionável por cena.",
  },  {
    // ⚠ id "canalizador" fica pra ficha antiga. Na 26.3 virou a Trilha Canalização.
    id:"canalizador", nome:"Canalizador (saiu na 26.3)", removida:true,
    pergunta:"Usa a Carga pura, no corpo, sem precisar de Eco.",
    foco:"Carga, Força, Destreza",
    pontosPericia:2,
    bonus:"Virou a Trilha Canalização. Ficha antiga: Bastião + Canalização.",
    nivel1:"—", nivel5:"—",
  },
  {
    id:"ritualista", nome:"Ritualista",
    pergunta:"Sabe, junta, acredita, e faz ritual. Não usa Eco.",
    foco:"Inteligência, Carga, Carisma",
    pontosPericia:4, periciaExtraPorNivel:1, semEco:true,
    bonus:"4 Pontos de Perícia no Nível 1 e +1 extra a cada nível. +2 em toda rolagem de ritual. Única Classe que faz ritual enorme e impossível. 1 ritual a mais a cada nível ímpar.",
    nivel1:"Leitura de Rito — olhando um ritual, feito ou desenhado, sabe o peso dele e pra que serve.",
    nivel5:"Sacrifício Mínimo — 1×/sessão, um sacrifício conta como o degrau de cima.",
  },
  {
    id:"comum", nome:"Comum",
    pergunta:"Gente que ainda não despertou poder nenhum. Existe em qualquer Tier.",
    foco:"qualquer um",
    pontosPericia:4, periciaExtraPorNivel:1, semEco:true,
    bonus:"4 Pontos de Perícia no Nível 1 e +1 extra a cada nível. Pode trancender pra Ressonante ou Ritualista, com o aval do Mestre.",
    nivel1:"Invisível pro Outro Lado — rastreio por Eco ou ritual contra você tem Desvantagem; o que caça pela alma passa reto na primeira vez.",
    nivel5:"Nervo de Gente — 1×/sessão, rola de novo um teste de medo ou de Salvaguarda e fica com o melhor.",
  },

];

/* ───────────────────────── origens ─────────────────────────────────── */
const PONTOS_PERICIA_DA_ORIGEM = 2;

const ORIGENS = [
  { id:"desperto-recente", nome:"Desperto Recente",
    quando:"O poder apareceu nele, sem explicação e sem ninguém antes. Acordou assim semana passada.",
    bonus:"+2 pontos de atributo à escolha", escolheAtributo:2,
    marca:"Vantagem em Iniciativa na 1ª rodada contra algo ligado a Devaneio." },
  { id:"herdeiro", nome:"Herdeiro",
    quando:"O poder vem de antes dele: família, casa, sobrenome. Alguém já teve, e alguém ensinou.",
    bonus:"+1 em Carga e +1 no atributo da linhagem", fixo:{ CARGA:1 }, escolheAtributo:1,
    marca:"Acesso a uma variante herdada de uma técnica ancestral." },
  { id:"zona-de-devaneio", nome:"Nascido numa Zona de Devaneio",
    quando:"Cresceu dentro do fenômeno. Pra ele isso é paisagem, não é notícia.",
    bonus:"+2 em Constituição ou Carisma", escolheEntre:["CON","CAR"], escolheQuanto:2,
    obrigacao:"Desconexão — você não entende uma coisa do mundo moderno que todo mundo entende. Escolha qual; Desvantagem em qualquer teste que dependa dela, e isso não melhora com o Nível.",
    marca:"Resistência a um risco comum da zona de origem." },
  { id:"sobrevivente-pacto-maldicao", nome:"Sobrevivente de Pacto/Maldição",
    quando:"O poder foi negociado ou imposto, e a conta ainda está aberta.",
    bonus:"+2 em Carga, −1 em Carisma", fixo:{ CARGA:2, CAR:-1 },
    obrigacao:"Cláusula — uma coisa que você não pode fazer. Fez, o seu poder cala por uma cena inteira, e a entidade fica sabendo.",
    marca:"1×/sessão negocia com a entidade, convertendo uma violação em benefício." },
  { id:"manifestacao", nome:"Manifestação (Eco sem portador)",
    quando:"Ele é o Eco. Não tem corpo de origem.",
    bonus:"Imune a dano que não leve Carga investida",
    obrigacao:"Âncora obrigatória — um objeto pessoal ou uma relíquia, à sua escolha; o que fizerem com ela, fazem com você. E Vulnerabilidade Espiritual: dano com Carga te acerta com +2 por ponto de Carga investido.",
    marca:"1×/sessão ignora a Vulnerabilidade Espiritual num ataque." },
  { id:"devoto", nome:"Devoto",
    quando:"O poder vem de uma fé que ele pratica, não de si mesmo.",
    bonus:"Acesso ao Milagre — um efeito de Bênção de Tier Menor sem gastar Carga, 1× por Descanso Longo",
    obrigacao:"Se você quebrou uma regra da sua própria fé nesta sessão, o Milagre não funciona. Quem decide é o Mestre, e ele avisa depois de você tentar.",
    marca:"Mais usos de Milagre por Descanso Longo." },
];

/* ───────────────────────── trilhas ─────────────────────────────────── */
/** Ranks em 1, 6, 11, 16 e 20. */
const rankDeTrilhaPorNivel = nivel =>
  nivel >= 20 ? 5 : nivel >= 16 ? 4 : nivel >= 11 ? 3 : nivel >= 6 ? 2 : 1;

const TRILHAS = [
  { id:"espadachim-ritualista", nome:"Espadachim Ritualista", classe:["ressonante"], cargaMin:4,
    conceito:"Combate corpo a corpo canalizado por Inteligência através de um objeto — a arma carrega o poder, não a pessoa." },
  { id:"metamorfose", nome:"Metamorfose", classe:["bastiao","ressonante"], cargaMin:6,
    conceito:"Transformação corporal ativa por Carga; a Carga vira atributo físico temporário." },
  { id:"canalizacao", nome:"Canalização", classe:["bastiao","ressonante","ritualista"], cargaMin:3,
    conceito:"Carga direto no corpo, sem Eco: cada ponto vale +2 em ataque físico, desvio, CON pra aguentar e perícia física. No Eco, 1 vale 1. Rank 2: Limite +1 no corpo. Rank 3: 1×/cena a Carga do golpe não sai da Reserva." },
  { id:"implantes", nome:"Implantes", classe:null, cargaMin:0,
    conceito:"Metal no corpo, criado com o Mestre (Pequeno = Peso de Corpo 1, Grande = 2). Não gasta Carga. O corpo aguenta Peso de Corpo até CON ÷ 2 (+2 no Rank 1). Rank 2: implantes +1 no que fazem. Quem tem Eco sofre Interferência: −2 na Reserva por implante (metade no Rank 2)." },
  { id:"vinculo-com-objeto", nome:"Vínculo com Objeto", classe:null, cargaMin:0,
    conceito:"Um item específico carrega Vínculo Ecoado permanente, crescendo junto com o personagem." },
  { id:"forjador", nome:"Forjador", classe:null, cargaMin:5,
    conceito:"Cria e ativa Objetos Ecoados a partir de itens comuns." },
  { id:"suporte", nome:"Suporte / Buffer", classe:null, cargaMin:3,
    conceito:"Concede bônus temporários a aliados em vez de dano direto." },
  { id:"amaldicoador", nome:"Amaldiçoador", classe:["ressonante"], cargaMin:6,
    conceito:"Impõe Condições e efeitos de Maldição a inimigos." },
  { id:"vinculo-amplo", nome:"Vínculo Amplo", classe:null, cargaMin:8,
    conceito:"Controla múltiplos Fragmentos/reservatórios menores simultaneamente." },
  { id:"mago", nome:"Mago", classe:["ressonante"], cargaMin:7,
    conceito:"Vários Espíritos Menores com contratos leves, em vez de um único Eco pessoal coerente." },
  // ⚠ id "ritualista" da TRILHA fica. Na 26.3 o nome virou Mestre de Cerimônia (a Classe agora é que se chama Ritualista).
  { id:"ritualista", nome:"Mestre de Cerimônia", classe:null, cargaMin:4,
    conceito:"Conduz os Rituais grandes: conta como várias Vozes sozinho e enxerga Escala e Peso de um Ritual alheio. Era a Trilha do Ritualista." },
  { id:"andarilho-t", nome:"Andarilho", classe:null, cargaMin:0,
    conceito:"Trilha sem Eco: movimento, rota e o que se atravessa. Não gasta Carga em Rank nenhum." },
  { id:"investigador", nome:"Investigador", classe:null, cargaMin:0,
    conceito:"Trilha sem Eco: pista, dedução e o que estava escondido. Não gasta Carga em Rank nenhum." },
  { id:"artifice", nome:"Artífice", classe:null, cargaMin:0,
    conceito:"Trilha sem Eco: ferramenta, conserto e improviso material. Não gasta Carga em Rank nenhum." },
  { id:"furia", nome:"Fúria", classe:["bastiao"], cargaMin:0,
    conceito:"Trilha de combate: ganha um Escalonamento de graça em cima da Vida perdida." },
  { id:"punho-ressonante", nome:"Punho Ressonante", classe:["bastiao"], cargaMin:0,
    conceito:"Trilha de combate corpo a corpo com Carga investida no próprio corpo." },
  { id:"golpe-certeiro", nome:"Golpe Certeiro", classe:["bastiao"], cargaMin:0,
    conceito:"Trilha de precisão: menos golpes, cada um valendo mais." },
  { id:"inspiracao", nome:"Inspiração", classe:["bastiao"], cargaMin:0,
    conceito:"Trilha de liderança: o que você dá aos outros vale mais que o que você faz sozinho." },
];

/** A trilha é de outra Classe? Custa 2 Pontos de Concepção permanentes a partir do Nível 6. */
const custoDeTrilhaForaDaClasse = (trilha, classeId, nivel) =>
  (trilha.classe && !trilha.classe.includes(classeId) && nivel >= 6) ? 2 : 0;

/** Faltar exatamente 1 de Carga não tranca: custa 1 Ponto de Concepção a mais. */
function checarCargaDeTrilha(trilha, carga) {
  const falta = trilha.cargaMin - carga;
  if (falta <= 0) return { ok:true,  custoExtra:0 };
  if (falta === 1) return { ok:true,  custoExtra:1, aviso:`Falta 1 de Carga para ${trilha.nome} — custa 1 Ponto de Concepção a mais.` };
  return { ok:false, custoExtra:0, erro:`${trilha.nome} pede Carga ${trilha.cargaMin}; você tem ${carga}.` };
}

/* ───────────────────────── aplicações ──────────────────────────────── */
/* As 23 da lista fechada. custoBase é a Carga mínima pra ligar; sai de
   DENTRO do Limite por Ação. Toda Aplicação custa 1 Ponto de Concepção. */
const CUSTO_CONCEPCAO_APLICACAO = 1;
const CUSTO_CONCEPCAO_REFORCO   = 1;
const APLICACOES_MIN = 0; /* 26.2: Aplicações saíram */
const APLICACOES_MAX = 4;

const APLICACOES = [
  { id:"dano-direto", nome:"Dano Direto", custoBase:1, danoBase:3, duracao:"instantâneo",
    faz:"Ataca um alvo usando a Carga investida." },
  { id:"alteracao-atributo", nome:"Alteração de Atributo Próprio", custoBase:2, danoBase:null, duracao:"1 rodada",
    faz:"Muda temporariamente Força, Destreza ou Constituição do usuário." },
  { id:"controle-debuff", nome:"Controle/Debuff em Alvo", custoBase:2, danoBase:null, duracao:"1 rodada",
    faz:"Reduz a Defesa Passiva ou penaliza uma rolagem específica do alvo." },
  { id:"deteccao", nome:"Detecção/Utilidade", custoBase:1, danoBase:null, duracao:"instantâneo",
    faz:"Acha, identifica ou percebe algo ligado ao Conceito. Alcance 10m + 10m por Carga além do Custo Base." },
  { id:"deslocamento", nome:"Deslocamento", custoBase:1, danoBase:null, duracao:"instantâneo",
    faz:"Move o usuário por uma distância curta. Ação Bônus. 10m + 5m por Carga além do Custo Base." },
  { id:"terreno", nome:"Terreno/Obstáculo", custoBase:2, danoBase:null, duracao:"1 cena",
    faz:"Cria ou altera um elemento do cenário. Não causa dano." },
  { id:"controle-corporal", nome:"Controle Corporal Alheio", custoBase:2, danoBase:null, duracao:"1 rodada",
    faz:"Restringe o movimento ou a ação de um alvo." },
  { id:"invocacao", nome:"Invocação de Aliado", custoBase:3, danoBase:null, duracao:"1 cena",
    faz:"Convoca um companheiro com três números tirados de você e um Traço." },
  { id:"suporte-cura", nome:"Suporte/Cura em Aliado", custoBase:2, danoBase:null, duracao:"instantâneo",
    faz:"Aplica um efeito benéfico em outra pessoa em vez de em si mesmo." },
  { id:"ilusao", nome:"Ilusão", custoBase:2, danoBase:null, duracao:"1 cena",
    faz:"Cria uma imagem, som ou presença falsa. Não causa dano." },
  { id:"interferencia-mental", nome:"Interferência Mental", custoBase:3, danoBase:null, duracao:"1 rodada",
    faz:"Mexe na percepção ou na decisão de um alvo, por uma rodada." },
  { id:"dominio-maquina", nome:"Domínio de Máquina", custoBase:2, danoBase:null, duracao:"1 cena",
    faz:"Comanda um dispositivo ou mecanismo." },
  { id:"penetracao", nome:"Penetração", custoBase:1, danoBase:null, duracao:"na ação",
    faz:"Ignora parte da redução ou da cobertura do alvo." },
  { id:"troca", nome:"Troca", custoBase:0, danoBase:null, duracao:"na ação",
    faz:"Troca de lugar, de alvo ou de recurso dentro da própria ação." },
  { id:"escalonamento", nome:"Escalonamento", custoBase:0, danoBase:null, duracao:"enquanto o número contar",
    faz:"Converte um número que a mesa já conta em bônus crescente. O Teto é a exceção declarada à regra de 1 Ponto, 1 Aplicação." },
  { id:"efeito-passivo", nome:"Efeito Passivo", custoBase:0, danoBase:null, duracao:"sempre ligado",
    faz:"Um efeito sempre ligado, que não precisa ser ativado nem recebe Carga." },
  { id:"modo", nome:"Modo", custoBase:1, danoBase:null, duracao:"até trocar de novo",
    faz:"Dois lados: um melhora, o outro piora. 1 de Carga pra trocar de lado." },
  { id:"transformacao", nome:"Transformação", custoBase:4, danoBase:null, duracao:"1 cena",
    faz:"Vira outra forma, redistribuindo os atributos. Aceita Repertório." },
  { id:"consumo", nome:"Consumo", custoBase:0, danoBase:null, duracao:"instantâneo",
    faz:"Gasta algo para obter efeito imediato." },
  { id:"copia", nome:"Cópia", custoBase:null, custoBaseTexto:"o dobro do que o dono paga, mínimo 1 e nunca acima do seu Limite",
    danoBase:null, danoBaseTexto:"o do dono, −2", duracao:"1 cena",
    faz:"Reproduz a Aplicação de outra pessoa por uma cena." },
  { id:"revide", nome:"Revide", custoBase:2, danoBase:null, danoBaseTexto:"o da sua Aplicação de ataque", duracao:"reação",
    faz:"Reação: disputa o Acerto dele com o seu; empate é seu. A Carga sai do Limite da rodada seguinte." },
  { id:"regeneracao", nome:"Regeneração", custoBase:0, danoBase:null, duracao:"sempre ligada",
    faz:"Recupera 1 de Vida por Ponto de Reforço no início do seu turno, até 4. Para em 0 de Vida." },
  { id:"transformacao-parcial", nome:"Transformação Parcial", custoBase:2, danoBase:null, duracao:"1 cena",
    faz:"Redistribui UM atributo em até 3 pontos. Membro permanente é Lastro, não Aplicação." },
];

const aplicacaoPorId = id => APLICACOES.find(x => x.id === id) || null;

/** Repertório: 1 Ponto de Concepção a cada 2 formas ALÉM da primeira. */
const APLICACOES_COM_REPERTORIO = ["transformacao","invocacao","modo"];
const custoDeRepertorio = formas => Math.ceil(Math.max(0, formas - 1) / 2);
const formasPorPontos   = pontos => 1 + 2 * pontos;

/** Aplicação cujo Custo Base é maior que o Limite por Ação não liga. */
const aplicacaoLiga = (aplicacao, a) =>
  aplicacao.custoBase === null || aplicacao.custoBase <= limitePorAcao(a);

/* ───────────────────────── lastro ──────────────────────────────────── */
/* Lastro dá Pontos de Concepção a mais, em troca de desvantagem permanente.
   O de meio ponto só conta EM PAR. */
const LASTRO = [
  { id:"membro", nome:"Um membro a menos, ou algo que o substitui mal", pontos:2 },
  { id:"sentido", nome:"Um sentido perdido ou muito prejudicado", pontos:2 },
  { id:"perseguido", nome:"Alguém ou algo caça você, e sabe onde procurar", pontos:2 },
  { id:"dependencia", nome:"Dependência de uma substância, ritual ou objeto", pontos:1 },
  { id:"marca", nome:"Uma marca visível que te identifica em qualquer lugar", pontos:1 },
  { id:"juramento", nome:"Um juramento que te tira opções em cena", pontos:1 },
  { id:"medo", nome:"Um medo específico que trava você", pontos:0.5 },
  { id:"fama-ruim", nome:"Fama ruim numa comunidade específica", pontos:0.5 },
  { id:"divida-material", nome:"Uma dívida material que cobra de tempos em tempos", pontos:0.5 },
];

/* 26.3 — o Lastro dá Ponto de Lastro quando atrapalha. As famílias: */
const FAMILIAS_LASTRO = [
  { id:"corpo", nome:"Corpo", ex:"um sentido reduzido · um membro a menos · uma marca que ninguém deixa de notar · doença crônica" },
  { id:"mente", nome:"Mente", ex:"medo de altura, de fogo, de sangue · vício · trauma que trava · não consegue mentir" },
  { id:"laco",  nome:"Laço",  ex:"alguém que depende de você · dívida com gente perigosa · um juramento · procurado pela lei" },
  { id:"eco",   nome:"Eco",   ex:"só funciona no escuro · faz barulho, luz ou cheiro · obedece outra pessoa também · cada uso cobra Vida", so:"eco" },
  { id:"rito",  nome:"Rito",  ex:"todo ritual apodrece algo perto · precisa de um componente raro · a voz falha", so:"rito" },
  { id:"metal", nome:"Metal", ex:"o implante falha onde tem interferência · precisa de manutenção · Rejeição fácil", so:"metal" },
];
/* Lastro antigo (26.1) → família nova, na migração. */
const FAMILIA_DO_LASTRO_ANTIGO = { membro:"corpo", sentido:"corpo", marca:"corpo", medo:"mente", dependencia:"mente",
  perseguido:"laco", juramento:"laco", "fama-ruim":"laco", "divida-material":"laco" };

/** Meio Lastro sozinho não paga nada: só conta em par. (26.1, só pra ficha antiga) */
const pontosDeLastro = ids => {
  const itens = ids.map(id => LASTRO.find(l => l.id === id)).filter(Boolean);
  const inteiros = itens.filter(l => l.pontos >= 1).reduce((s, l) => s + l.pontos, 0);
  const meios = itens.filter(l => l.pontos === 0.5).length;
  return inteiros + Math.floor(meios / 2);
};

/* ───────────────────────── régua de DC ─────────────────────────────── */
const DC = [
  { nome:"Simples",  dc:9,  quando:"Alguém treinado quase não erra; só rola porque a cena está tensa." },
  { nome:"Comum",    dc:12, quando:"O teste padrão do dia a dia de aventura. Comece sempre aqui." },
  { nome:"Difícil",  dc:15, quando:"Exige treino de verdade ou uma boa ideia." },
  { nome:"Severa",   dc:18, quando:"Especialistas erram; sem preparo, praticamente não acontece." },
  { nome:"Extrema",  dc:21, quando:"No limite do que um humano faz. Avise antes." },
];
const DC_SALVAGUARDA = { leve:12, moderada:15, severa:18 };

/* ───────────────────────── migração 26.1 → 26.2 ─────────────────────── */
/* 26.4 não muda o formato da ficha: só 26.1, 26.2 (ou sem edição) precisam converter. */
const precisaMigrar = f => !!f && (!f.sistema || f.sistema === "ressonancia") && !!f.atributosBase && (!f.edicao || f.edicao === "26.1" || f.edicao === "26.2");
function migrar262(f0){
  const f = JSON.parse(JSON.stringify(f0));
  const nivel = Math.max(1, f.nivel || 1), teto = periciaMaxima(nivel);
  const VAL = [0, 2, 3, 4, 5];
  const per = {};
  for (const [id, g] of Object.entries(f.pericias || {})) {
    const v = Math.min(teto, VAL[g] ?? (+g || 0));
    if (v > 0) per[id] = v;
  }
  /* Converter grau em número pode passar do orçamento novo: corta do maior pro menor até caber. */
  const cls = CLASSES.find(c => c.id === f.classeId);
  const orc = pontosDePericia(nivel, 2);
  let tot = Object.values(per).reduce((x, y) => x + y, 0), cortou = false;
  while (tot > orc) {
    const [k] = Object.entries(per).sort((x, y) => y[1] - x[1])[0];
    per[k]--; if (!per[k]) delete per[k]; tot--; cortou = true;
  }
  if (cortou) f.anotacoes = ((f.anotacoes || "") + "\n[26.2] As perícias viraram número e foram ajustadas pra caber em " + orc + " pontos. Dá pra redistribuir no Editar.").trim();
  f.periciasAntigas = f.pericias || {};
  f.pericias = per;
  const aps = (f.aplicacoes || []).filter(x => x && x.id);
  if (!f.eco) {
    const nomes = aps.map(x => (x.nome || "").trim()).filter(Boolean);
    const linhas = aps.map(x => {
      const ap = aplicacaoPorId(x.id), n = (x.nome || "").trim();
      return "• " + (n ? n + " (" + (ap ? ap.nome : x.id) + ")" : (ap ? ap.nome : x.id)) + (x.nota ? ": " + x.nota : "");
    });
    f.eco = {
      nome: nomes.length === 2 ? nomes.join(" e ") : nomes.length === 1 ? nomes[0]
          : ((f.conceito || "").length <= 40 ? (f.conceito || "") : (nomes[0] || "")),
      tipo: nomes.length === 2 ? "Eco duplo" : "",
      descricao: [f.conceito, ...linhas].filter(Boolean).join("\n"),
    };
  }
  if (aps.length) f.aplicacoesAntigas = aps;
  f.aplicacoes = [];
  if (f.classeId === "andarilho") {
    f.classeId = "canalizador";
    f.anotacoes = ((f.anotacoes || "") + "\n[26.2] A classe Perito saiu: a ficha virou Canalizador. Troque no Editar se preferir.").trim();
  }
  f.lastro = (f.lastro || []).map(l => (l && typeof l === "object") ? l.id : l).filter(Boolean);
  f.edicaoAntiga = f.edicao || "26.1";
  f.edicao = "26.2"; f.versao = 4; f.sistema = f.sistema || "ressonancia";
  return f;
}

/* ───────────────────────── migração 26.2 → 26.3 ─────────────────────── */
const nota = (f, s) => { f.anotacoes = ((f.anotacoes || "") + "\n[26.3] " + s).trim(); };
function migrar263(f0){
  const f = JSON.parse(JSON.stringify(f0));
  if (f.classeId === "canalizador") {
    f.classeId = "bastiao";
    const velha = TRILHAS.find(t => t.id === f.trilhaId);
    if (f.trilhaId && f.trilhaId !== "canalizacao")
      nota(f, "A Trilha " + (velha ? velha.nome : f.trilhaId) + " foi trocada por Canalização, que guarda o +2 de Carga no corpo. Dá pra voltar no Editar.");
    f.trilhaId = "canalizacao";
    nota(f, "O Canalizador saiu: a ficha virou Bastião com a Trilha Canalização.");
  }
  /* Lastro antigo (lista de ids) vira Lastro novo (família + texto). */
  if (!Array.isArray(f.lastros)) {
    f.lastros = (f.lastro || []).map(l => (l && typeof l === "object") ? l.id : l).filter(Boolean).map(id => {
      const v = LASTRO.find(x => x.id === id);
      return { familia: FAMILIA_DO_LASTRO_ANTIGO[id] || "corpo", texto: v ? v.nome : String(id) };
    });
    if (f.lastros.length) nota(f, "O Lastro voltou: não dá mais ponto, dá Ponto de Lastro quando atrapalha. Os seus foram mantidos.");
  }
  f.lastroAntigo = f.lastro || [];
  f.lastro = [];
  if (typeof f.folego !== "number") f.folego = 1;
  if (typeof f.tier !== "number") f.tier = 0;
  f.edicaoAntiga = f.edicaoAntiga || f0.edicao || "26.2";
  f.edicao = EDICAO; f.versao = 5; f.sistema = f.sistema || "ressonancia";
  return f;
}
/** Leva qualquer ficha antiga do Ressonância pra edição atual (26.1 → 26.2 → 26.3). */
function migrar(f0){
  const ed = (f0 && f0.edicao) || "26.1";
  const f = (ed === "26.1" || !f0.edicao) ? migrar262(f0) : f0;
  return migrar263(f);
}

window.RSS.R = { EDICAO, TIERS, tierDe, tetoHumano, nomeDoAtributo, PONTOS_ATRIBUTO_TIER_BAIXO, maxLastros, FOLEGO_MAX, FAMILIAS_LASTRO, migrar, migrar263, desvio, ataqueCorpo, ataqueDistancia, ARMAS, valorDaCarga, periciaMaxima, precisaMigrar, migrar262, ATRIBUTOS, PONTOS_ATRIBUTO_CRIACAO, ATRIBUTO_MIN, ATRIBUTO_TETO_BASE, tetoAtributo, somaAtributos, vidaMaxima, reservaMaxima, limitePorAcao, estouroMaximo, defesaPassiva, defesaAtiva, pesoMaximo, reducaoDeDano, iniciativa, fadigaParaDebilitar, pontosDeConcepcao, pontosDeAtributo, pontosDePericia, pontosDeTrilha, tetoDeLastro, cargaParaRepartir, TETO_DANO_BASE_ECO, GRAUS, custoDoGrau, grauMaximoPorNivel, PERICIAS, bonusDePericia, CLASSES, PONTOS_PERICIA_DA_ORIGEM, ORIGENS, rankDeTrilhaPorNivel, TRILHAS, custoDeTrilhaForaDaClasse, checarCargaDeTrilha, CUSTO_CONCEPCAO_APLICACAO, CUSTO_CONCEPCAO_REFORCO, APLICACOES_MIN, APLICACOES_MAX, APLICACOES, aplicacaoPorId, APLICACOES_COM_REPERTORIO, custoDeRepertorio, formasPorPontos, aplicacaoLiga, LASTRO, pontosDeLastro, DC, DC_SALVAGUARDA };

/* ponte pro ficha.js da câmara, que já destrutura window.RSS.REGRAS */
/* Lê a Classe da ficha aberta: sem isso o criador dizia Reserva 38 e a
   câmara dizia 36 pro MESMO personagem, porque o +2 do Ressonante e o
   +2/Nível do Bastião ficavam de fora. Duas telas, um número só. */
const _classe = () => (window.RSS.ficha && window.RSS.ficha.classeId) || null;
const _nivel  = () => (window.RSS.ficha && window.RSS.ficha.nivel) || 1;
/* Bônus do Mestre. Nenhuma fórmula do livro produz isso: é o Mestre
   dizendo "você ganhou +5 de Vida nessa missão". Fica guardado na ficha,
   entra depois da fórmula e nunca derruba o máximo abaixo de 1. */
/* Bônus dos ITENS EQUIPADOS. Item no fundo da mochila não empurra número
   nenhum — é a diferença entre carregar e usar. */
const _itens = () => {
  const f = window.RSS.ficha && window.RSS.ficha.salva;
  const I = window.RSS.Itens;
  return (f && I) ? I.somaBonus(f.itens || []) : {};
};
const _bonus = k => (_itens()[k] || 0);
window.RSS.REGRAS = {
  vidaMaxima: a => Math.max(1, vidaMaxima(a, _classe(), _nivel()) + _bonus("vida")),
  reserva:    a => Math.max(1, reservaMaxima(a, _classe()) + _bonus("reserva")),
  limite:     limitePorAcao,
  defesaPassiva: a => defesaPassiva(a) + _bonus("defesa"),
  pesoMaximo:    a => pesoMaximo(a) + _bonus("peso"),
  alcance: c => 5 + 5 * c,
  DC: DC.map(d => [d.nome.toLowerCase(), d.dc]),
};
})();

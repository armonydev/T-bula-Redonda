/* ═══ ficha.js — a ficha em si. Só lê REGRAS; não inventa número ═══ */
(() => {
"use strict";
const R = window.RSS, { $, $$, rnd, REGRAS, REDUZ } = R;

/* A ficha vem do criador (criar.html) quando existe uma salva neste
   navegador. Sem nenhuma salva, cai no Theodor, que é o boneco de teste
   desta câmara desde o começo. É o único lugar onde os dois se encontram. */
const THEODOR = { attrs:{FOR:7,DES:7,CON:4,INT:7,CARGA:4,CAR:8}, nivel:2, nome:"Theodor" };
function daMemoria(){
  try{
    const Arm = window.RSS && window.RSS.Arm; if(!Arm) return null;
    const f = Arm.carregar(Arm.idAtual()); if(!f || !f.atributosBase) return null;
    const R26 = window.RSS.R;
    const a = {...f.atributosBase}, o = R26.ORIGENS.find(x=>x.id===f.origemId), c = R26.CLASSES.find(x=>x.id===f.classeId);
    if(o && o.fixo) for(const [k,v] of Object.entries(o.fixo)) a[k]=(a[k]||0)+v;
    for(const [k,v] of Object.entries(f.escolhaOrigem||{})) a[k]=(a[k]||0)+v;
    if(c && c.bonusCarga) a.CARGA=(a.CARGA||0)+c.bonusCarga;
    const vista = R26.precisaMigrar(f) ? R26.migrar(f) : f;
    return { attrs:a, nivel:f.nivel||1, nome:f.nome||"Sem nome", salva:f, vista, classeId:vista.classeId, trilhaId:vista.trilhaId };
  }catch{ return null; }
}
const base = daMemoria() || THEODOR;
const ficha = R.ficha = { attrs:base.attrs, vida:0, carga:0, nivel:base.nivel, nome:base.nome,
                          classeId:base.classeId||null, trilhaId:base.trilhaId||null, salva:base.salva||null, vista:base.vista||null };
window.RSS.ficha = ficha;   // a ponte do REGRAS lê daqui
if (base.salva){
  const R26 = window.RSS.R, f0 = base.salva;
  const c = R26.CLASSES.find(x=>x.id===f0.classeId), o = R26.ORIGENS.find(x=>x.id===f0.origemId);
  const põe = (id,v) => { const e=document.getElementById(id); if(e&&v) e.textContent=v; };
  põe("rs-nome", f0.nome);
  põe("rs-epi", f0.descricao || f0.conceito);
  põe("rs-classe", c && c.nome);
  põe("rs-origem", o && o.nome);
  const nv = document.querySelector(".retrato .nivel"); if (nv) nv.textContent = f0.nivel;
  if (f0.retrato) {
    const cx = document.querySelector(".retrato");
    if (cx && !cx.querySelector("img.retrato-foto")) {
      const img = document.createElement("img");
      img.className = "retrato-foto"; img.alt = "";
      img.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover";
      img.onerror = () => img.remove();
      img.src = f0.retrato;
      cx.prepend(img);
    }
  }

  /* O PODER. Sem isto o jogador montava "Ferrugem" no criador, abria a ficha
     e lia "Razão e Emoção" — o Eco do Theodor. Era a primeira coisa que ele
     ia notar, e a que mais faria parecer que o site está quebrado. */
  const v0 = base.vista || f0, eco = v0.eco || {};
  { const m = document.getElementById("rs-moeda"); if (m) m.textContent = +(f0.moeda || 0); }
  if (R26.precisaMigrar(f0)) {
    const ban = document.createElement("div");
    ban.className = "old-26";
    ban.style.cssText = "display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:10px 0;padding:10px 12px;border:2px solid var(--vida);border-radius:10px";
    ban.innerHTML = `<b style="background:var(--vida);color:#111;padding:2px 8px;border-radius:6px">OLD · ${f0.edicao||"26.1"}</b>
      <span style="flex:1;min-width:180px">Esta ficha está no modelo antigo. Os números abaixo já usam a ${R26.EDICAO}. Atualizar grava a conversão na ficha (o que mudou vai pras Anotações).</span>
      <button class="botao" type="button" id="b-migrar">Atualizar pra ${R26.EDICAO}</button>`;
    const alvo = document.getElementById("attrs"); if (alvo) alvo.before(ban);
    ban.querySelector("#b-migrar").addEventListener("click", () => {
      window.RSS.Arm.salvar(R26.migrar(f0)); location.reload(); });
  }
  if (eco.nome || f0.conceito) {
    põe("rs-conceito", eco.nome || f0.conceito);
    põe("rs-conceito-sub", eco.tipo || "Eco");
    põe("rs-aba-eco", "Eco");
  }
  /* História: as anotações do jogador no lugar do passado do Theodor. */
  const hist = document.getElementById("rs-historia");
  if (hist) {
    const seg0 = s => String(s ?? "").replace(/[&<>"']/g, c =>
      ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
    const partes = [];
    if (f0.descricao) partes.push(["Quem ele é", f0.descricao]);
    const vv = base.vista || f0;
    const t0 = R26.TRILHAS.find(x=>x.id===vv.trilhaId);
    if (t0) partes.push(["Trilha — " + t0.nome, t0.conceito]);
    (vv.lastros||[]).forEach(l => {
      const fam = R26.FAMILIAS_LASTRO.find(x=>x.id===l.familia);
      partes.push(["Lastro — " + (fam ? fam.nome : l.familia), l.texto || "—"]);
    });
    if ((vv.lastros||[]).length || typeof vv.folego === "number")
      partes.push(["Ponto de Lastro " + (vv.folego ?? 1) + "/" + R26.FOLEGO_MAX, "Ganha 1 quando um Lastro atrapalha. Gasta: +3 numa rolagem · tira 1 Fadiga · +2 de Carga · os 3 pra ficar de pé com 1 de Vida."]);
    if (f0.anotacoes) partes.push(["Anotações", f0.anotacoes]);
    if (partes.length) hist.innerHTML = partes.map(([t,d]) =>
      `<div class="item"><b>${seg0(t)}</b><span>${seg0(d)}</span></div>`).join("");
  }

  const lista = document.getElementById("rs-aplicacoes");
  if (lista) {
    const seg = t => String(t ?? "").replace(/[&<>"']/g, c =>
      ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
    const a = base.attrs, I = a.INT, C = a.CARGA;
    const tab = [["Ataca", `1d20 + INT ${I} + Carga gasta`], ["Ataca com o corpo", "1d20 + FOR ou DES + Carga gasta"],
      ["Reforça / Protege", `+Carga gasta no atributo, por ${I} rodadas`], ["Transforma", "tamanho pela Carga + Carga no atributo da forma"],
      ["Prende", `1d20 + INT ${I} + Carga, contra 1d20 + FOR`], ["Cura", "Carga gasta = Vida; 5 recupera um membro"],
      ["Percebe", `1d20 + INT ${I} + Carga gasta`], ["Área / teleguiado", "+2 de Carga cada"]];
    lista.innerHTML = `<div class="item"><b>O que faz</b><span style="white-space:pre-wrap">${seg(eco.descricao || "Descreva o Eco no Editar da ficha.")}</span></div>` +
      `<button class="item" aria-expanded="false" data-tilt><b>As contas do poder</b><span>no máximo ${C} de Carga por ação</span>` +
      `<span class="detalhe"><em>${tab.map(([k,v]) => `<b>${k}:</b> ${seg(v)}`).join("<br>")}</em></span></button>`;
  }
}
ficha.vida = REGRAS.vidaMaxima(ficha.attrs); ficha.carga = REGRAS.reserva(ficha.attrs);

const ATTRS = [
  ["FOR","Força","i-forca","var(--laranja)","p-forca"],
  ["DES","Destreza","i-destreza","var(--menta)","p-destreza"],
  ["CON","Constituição","i-constituicao","var(--vida)","p-constituicao"],
  ["INT","Inteligência","i-inteligencia","var(--lilas)","p-inteligencia"],
  ["CARGA","Carga","i-carga","var(--carga)","p-carga"],
  ["CAR","Carisma","i-carisma","var(--ouro)","p-carisma"],
];
const COR = Object.fromEntries(ATTRS.map(([k,,,c]) => [k,c]));
const RGB = { FOR:"255,144,87", DES:"125,220,150", CON:"255,90,122", INT:"187,140,255", CARGA:"86,214,234", CAR:"255,200,87" };
const ICO_PER = { FOR:"i-forca", DES:"i-destreza", CON:"i-constituicao", INT:"i-inteligencia", CARGA:"i-carga", CAR:"i-carisma" };
const R26 = window.RSS.R;
const valPer = id => { const v = ficha.vista || ficha.salva; return +((v && v.pericias && v.pericias[id]) || 0); };
const FISICO = new Set(["FOR","DES","CON"]);
const ico = id => `<svg viewBox="0 0 24 24"><use href="#${id}"/></svg>`;

function derivados(animar){
  const a = ficha.attrs, vm = REGRAS.vidaMaxima(a), rm = REGRAS.reserva(a);
  $("#x-vida").textContent = vm; $("#x-res").textContent = rm;
  $("#x-lim").textContent = REGRAS.limite(a);
  $("#x-def").textContent = "+" + R26.desvio(a);
  $("#x-alc").textContent = a.FOR + " / " + a.DES;
  $("#x-peso").textContent = REGRAS.pesoMaximo(a);

  const nv = $("#n-vida"), nr = $("#n-res");
  if (animar){
    R.Anim.numero(nv, parseInt(nv.textContent)||0, ficha.vida, 560, v => v);
    R.Anim.numero(nr, parseInt(nr.textContent)||0, ficha.carga, 560, v => v);
  } else { nv.textContent = ficha.vida; nr.textContent = ficha.carga; }
  $("#m-vida").textContent = "/ " + vm; $("#m-res").textContent = "/ " + rm;
  $("#b-vida").style.width = (100*ficha.vida/vm)+"%";
  $("#b-res").style.width  = (100*ficha.carga/rm)+"%";
  if (!R.Estado.travado) R.Estado.set(ficha.carga === 0 ? "sobrecarga" : "normal");
}

function montarAttrs(){
  const box = $("#attrs"); box.innerHTML = "";
  for (const [k,nome,ic,cor,cl] of ATTRS){
    const b = document.createElement("button");
    b.type = "button"; b.className = "atr "+cl; b.style.setProperty("--cor",cor); b.dataset.attr = k;
    b.innerHTML = ico(ic)+`<span class="v">${ficha.attrs[k]}</span><span class="k">${nome}</span>`;
    b.addEventListener("click", () => abrir({titulo:nome, chave:k, bonus:0, fisico:FISICO.has(k), tipo:"teste de atributo"}));
    b.addEventListener("pointerenter", () => {
      R.Som.bip("hover");
      const r = b.getBoundingClientRect();
      if (k === "CARGA") R.Po.jorro("faisca", r.left+r.width/2, r.top+16, 7, RGB.CARGA);
      if (k === "INT"){
        const v = b.querySelector(".v"), real = ficha.attrs.INT; let i = 0;
        const t = setInterval(() => { v.textContent = Math.floor(rnd(1,20)); if (++i>4){ clearInterval(t); v.textContent = real; } }, 42);
      }
    }, { passive:true });
    box.append(b);
  }
}
function montarPericias(){
  const box = $("#pers"); box.innerHTML = "";
  for (const p of R26.PERICIAS){
    const v = valPer(p.id), chave = p.attr;
    const b = document.createElement("button");
    b.type = "button"; b.className = "per";
    b.innerHTML = `<span class="bolinha" style="--cor:${COR[chave]}">${ico(ICO_PER[chave])}</span>
      <span class="t"><b>${p.nome}</b><i>${chave}${v ? " + " + v : ""}${p.poder ? " · poder" : ""}</i></span>
      <span class="b">+${ficha.attrs[chave] + v}</span>`;
    b.addEventListener("click", () => abrir({titulo:p.nome, chave, bonus:v, fisico:FISICO.has(chave) && !p.poder, tipo:"perícia"}));
    box.append(b);
  }
}

/*── barra de rolagem 26.2: clicou, rolou. Carga e arma ficam aqui em cima ──*/
const barra = { carga:0, arma:0 };
function montarBarra(){
  if ($("#barra-rolar")) return;
  const el = document.createElement("div");
  el.id = "barra-rolar"; el.className = "cartao";
  el.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 12px;margin:10px 0";
  el.innerHTML = `
    <span style="display:flex;gap:6px;align-items:center"><b>Carga na rolagem</b>
      <button class="botao peq calado" type="button" data-bc="-1" aria-label="Menos Carga">−</button>
      <b id="bc-v" style="min-width:2ch;text-align:center;font-size:1.2em">0</b>
      <button class="botao peq calado" type="button" data-bc="1" aria-label="Mais Carga">+</button></span>
    <label style="display:flex;gap:6px;align-items:center"><b>Arma</b>
      <select id="bc-arma">${R26.ARMAS.map((x,i) => `<option value="${i}">${x.nome} +${x.bonus}</option>`).join("")}</select></label>
    <span style="display:flex;gap:6px;flex-wrap:wrap">
      <button class="botao peq" type="button" data-rapido="corpo">Ataque perto (FOR)</button>
      <button class="botao peq" type="button" data-rapido="longe">Ataque longe (DES)</button>
      <button class="botao peq" type="button" data-rapido="desvio">Desvio (DES)</button>
      <button class="botao peq" type="button" data-rapido="poder">Poder (INT)</button>
      <button class="botao peq calado" type="button" id="b-chat">Copiar pro chat</button></span>
    <small style="flex-basis:100%;opacity:.75">Clicou num atributo, perícia ou botão: rola na hora. 20 natural anula o dado do oponente
      (se ele não tirar 20 também). 1 natural: o teu dado não conta.</small>`;
  const alvo = $("#attrs"); alvo.before(el);
  el.addEventListener("click", ev => {
    const b = ev.target.closest("[data-bc]");
    if (b){ const lim = Math.min(REGRAS.limite(ficha.attrs), ficha.carga);
      barra.carga = Math.max(0, Math.min(lim, barra.carga + (+b.dataset.bc))); $("#bc-v").textContent = barra.carga; return; }
    const r = ev.target.closest("[data-rapido]");
    if (r){
      const arma = R26.ARMAS[barra.arma].bonus, bast = ficha.classeId === "bastiao" ? 1 : 0;
      /* 26.4: Luta soma no ataque perto, Pontaria no ataque longe */
      const per = ((ficha.vista || ficha.salva || {}).pericias) || {};
      const T = { corpo:{titulo:"Ataque perto", chave:"FOR", bonus:arma + bast + (+per.luta || 0), fisico:true, tipo:"ataque"},
                  longe:{titulo:"Ataque longe", chave:"DES", bonus:arma + bast + (+per.pontaria || 0), fisico:true, tipo:"ataque"},
                  desvio:{titulo:"Desvio", chave:"DES", bonus:0, fisico:true, tipo:"desvio"},
                  poder:{titulo:"Poder", chave:"INT", bonus:0, fisico:false, tipo:"poder do Eco"} }[r.dataset.rapido];
      return abrir(T);
    }
    if (ev.target.closest("#b-chat")) return copiarPraChat(ev.target.closest("#b-chat"));
  });
  el.querySelector("#bc-arma").addEventListener("change", e => { barra.arma = +e.target.value; });
}
function textoPraChat(){
  const f = ficha.vista || ficha.salva || {}, a = ficha.attrs, eco = f.eco || {};
  const itens = (ficha.salva && ficha.salva.itens) || [];
  return [
    `Nome: ${ficha.nome}${f.descricao ? ", " + f.descricao : ""}`,
    `Idade: ${f.idade || ""}`, `Nacionalidade: ${f.nacionalidade || ""}`, `Nível: ${ficha.nivel}`, "",
    `Força: ${a.FOR}`, `Destreza: ${a.DES}`, `Constituição: ${a.CON}`, `Inteligência: ${a.INT}`, `Carga: ${a.CARGA}`, `Carisma: ${a.CAR}`, "",
    `Vida: ${REGRAS.vidaMaxima(a)}`, `Reserva de Carga: ${REGRAS.reserva(a)}`, "",
    `Inventário:`, ...(itens.length ? itens.map(i => `[${i.qtd || 1}] ${i.nome}`) : ["—"]),
    `Moeda: ${(ficha.salva && ficha.salva.moeda) || 0}`, "",
    `Ecos:`, `(Nome) ${eco.nome || f.conceito || ""}`, `(Tipo) ${eco.tipo || ""}`,
  ].join("\n");
}
async function copiarPraChat(botao){
  const t = textoPraChat();
  try{ await navigator.clipboard.writeText(t); }
  catch{ const x = document.createElement("textarea"); x.value = t; x.style.position = "fixed"; x.style.opacity = "0";
    document.body.append(x); x.select(); try{ document.execCommand("copy"); }catch{} x.remove(); }
  if (botao){ const antes = botao.textContent; botao.textContent = "Copiado"; setTimeout(() => botao.textContent = antes, 1400); }
}

/*── diálogo antigo: não abre mais. Rolar é um clique. ──*/
function abrir(t){
  R.Som.bip("clique");
  const gasto = Math.min(barra.carga, ficha.carga);
  if (gasto){ ficha.carga = Math.max(0, ficha.carga - gasto); R.Anim.delta($("#n-res"), -gasto); }
  barra.carga = 0; const v = $("#bc-v"); if (v) v.textContent = 0;
  derivados(true);
  rolar(t, gasto);
}
const fechar = () => { $("#veu").classList.remove("on"); };

/*── rolagem ──*/
function rolar(t, gasto){
  const atrib = ficha.attrs[t.chave];
  const dado = 1 + Math.floor(Math.random()*20);
  const cv = R26.valorDaCarga(gasto, ficha.classeId, t.fisico, ficha.trilhaId);
  const soma = (dado === 1 ? 0 : dado) + atrib + (t.bonus||0) + cv;
  const face = $("#r-face"), lance = $("#lance");
  face.style.background = COR[t.chave];
  $("#r-q").textContent = t.titulo;
  const ps = ["1d20", t.chave.toLowerCase()];
  if (t.bonus) ps.push("bônus"); if (gasto) ps.push("carga");
  $("#r-d").textContent = ps.join(" + ");
  $("#r-tot").textContent = "—"; $("#r-cont").textContent = "";
  $("#r-fita").textContent = "rolando…"; $("#r-fita").className = "fita ok";
  $("#result").classList.add("on"); lance.classList.add("girando");

  let i = 0; const passos = REDUZ ? 1 : 17;
  (function girar(){
    face.textContent = 1 + Math.floor(Math.random()*20); i++;
    if (i < passos) return void setTimeout(girar, 26 + i*10);
    lance.classList.remove("girando");
    face.textContent = dado;
    R.Anim.numero($("#r-tot"), 0, soma, 420);
    let c = `${dado === 1 ? "dado não conta" : dado + " no dado"} + ${atrib} ${t.chave.toLowerCase()}`;
    if (t.bonus) c += ` + ${t.bonus} bônus`;
    if (gasto)   c += ` + ${cv} da carga (${gasto} gasta)`;
    $("#r-cont").textContent = c;
    const f = $("#r-fita");
    f.className = "fita " + (dado===20||dado===1 ? "cri" : "ok");
    f.textContent = dado===20 ? "20 natural: anula o dado do oponente (se ele não tirar 20 também)"
                  : dado===1  ? "1 natural: o teu dado não conta, vale só o bônus"
                  : t.tipo === "ataque" ? "ataque: o alvo desvia com 1d20 + DES. Falhou: dano = ataque − CON"
                  : t.tipo === "desvio" ? "desvio: empatou ou passou o ataque, não toma nada"
                  : "total da rolagem";
    if (dado === 20){
      R.Som.bip("critico"); R.Camera.batida(1.4);
      const r = face.getBoundingClientRect();
      R.Po.jorro("faisca", r.left+r.width/2, r.top+r.height/2, 30, "255,200,87");
      const tt = $("#r-tot"); tt.classList.add("estourar"); setTimeout(() => tt.classList.remove("estourar"), 420);
    } else if (dado === 1){
      R.Som.bip("erro");
      document.body.classList.add("congelado");
      setTimeout(() => document.body.classList.remove("congelado"), 170);
      R.Estado.pulso("corrompido", 1000);
      R.Corrupcao.set(4, 1200);
      R.Falha.disparar(3);
      R.Camera.aplicar({ tremor:.7, zoom:1.01, distorcao:.5, duracao:900 });
    } else R.Som.bip("guia");
    R.Segredos?.rolagem(dado);
  })();
}

/*── nível ──*/
function subirNivel(){
  ficha.nivel++;
  R.Anim.numero($("#nivel"), ficha.nivel-1, ficha.nivel, 400);
  ficha.attrs.CON++; ficha.attrs.CARGA++;
  const antes = ficha.vida;
  ficha.vida = REGRAS.vidaMaxima(ficha.attrs); ficha.carga = REGRAS.reserva(ficha.attrs);
  R.Estado.pulso("espetaculo", 2600);
  R.Som.bip("nivel");
  $("#palco-n").textContent = ficha.nivel;
  $("#cartaz").classList.add("on");
  R.Po.jorro("confete", innerWidth/2, innerHeight*.52, 70, "187,140,255");
  setTimeout(() => R.Po.jorro("confete", innerWidth*.3, innerHeight*.45, 40, "255,200,87"), 160);
  setTimeout(() => R.Po.jorro("confete", innerWidth*.7, innerHeight*.45, 40, "86,214,234"), 280);
  R.Camera.batida(.8);
  setTimeout(() => {
    $("#cartaz").classList.remove("on");
    for (const k of ["CON","CARGA"]){
      const card = $(`.atr[data-attr="${k}"]`); if (!card) continue;
      const v = card.querySelector(".v");
      R.Anim.numero(v, ficha.attrs[k]-1, ficha.attrs[k], 560);
      R.Anim.delta(v, 1);
      card.style.animation = "none"; void card.offsetWidth;
      card.style.animation = "p-impacto .5s cubic-bezier(.3,1.5,.4,1)";
      const r = card.getBoundingClientRect();
      R.Po.jorro("faisca", r.left+r.width/2, r.top+20, 10, RGB[k]);
    }
    $$(".atr").forEach((el,i) => { el.style.animation = "none"; void el.offsetWidth;
      el.style.animation = `entrar .4s ${i*.05}s both cubic-bezier(.2,1.3,.3,1)`; });
    montarPericias(); derivados(true);
    R.Anim.delta($("#n-vida"), ficha.vida - antes);
    R.Falha.registrar(".quem h2,.atr .v,.der .v,.per .t b,.guia,.logo h1");
  }, 2300);
}

R.Ficha = { montar(){
  montarAttrs(); montarPericias(); derivados(false);

  montarBarra();
  $("#dlg-x").addEventListener("click", fechar);
  $("#r-x").addEventListener("click", () => $("#result").classList.remove("on"));

  $("#descansar").addEventListener("click", () => {
    const dv = REGRAS.vidaMaxima(ficha.attrs)-ficha.vida, dc = REGRAS.reserva(ficha.attrs)-ficha.carga;
    ficha.vida = REGRAS.vidaMaxima(ficha.attrs); ficha.carga = REGRAS.reserva(ficha.attrs);
    derivados(true);
    R.Estado.pulso("eco", 1800);
    ["#o-vida","#o-res"].forEach(s => { const e = $(s); e.classList.remove("on"); void e.offsetWidth; e.classList.add("on"); });
    R.Po.jorro("faisca", innerWidth/2, innerHeight*.35, 18, "125,220,150");
    R.Som.bip("guia");
    R.Anim.delta($("#n-vida"), dv); R.Anim.delta($("#n-res"), dc);
  });

  /* ── mexer na Vida e na Carga atuais ──
     O máximo já sai da fórmula e não é pra ser editado. O que a mesa mexe
     é o valor ATUAL — e ele PODE passar do máximo: é assim que entra vida
     ou carga temporária que o Mestre deu. O piso é zero; teto não tem. */
  document.addEventListener("click", ev => {
    const el = ev.target.closest("[data-ajusta]"); if(!el) return;
    const qual = el.dataset.ajusta, d = +el.dataset.d;
    const antes = qual === "vida" ? ficha.vida : ficha.carga;
    const depois = Math.max(0, antes + d);
    if(qual === "vida") ficha.vida = depois; else ficha.carga = depois;
    derivados(true);
    R.Anim.delta($(qual === "vida" ? "#n-vida" : "#n-res"), depois - antes);
  });


  /* ═══ a aba Itens ═══
     Montada da ficha salva, não escrita à mão no HTML. O que o Kainã
     pediu: um item é um pedaço de JSON pequeno o bastante pra caber numa
     mensagem — ele manda o código, o jogador cola aqui e o item entra. */
  function itensDaFicha(){
    const f = ficha.salva;
    if(!f) return null;
    if(!Array.isArray(f.itens)) f.itens = [];
    return f.itens;
  }
  function pintarItens(){
    const palco = document.getElementById("itens-palco"); if(!palco) return;
    const I = window.RSS.Itens, lista = itensDaFicha();
    const seg = t => String(t ?? "").replace(/[&<>"']/g, c =>
      ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    if(!lista){
      palco.innerHTML = `<p class="nada-itens">Esta é a ficha de demonstração.
        Crie ou abra uma ficha sua pra ter inventário.</p>`;
      return;
    }
    const peso = I.pesoTotal(lista), max = REGRAS.pesoMaximo(ficha.attrs);
    const soma = I.somaBonus(lista);
    const ativos = I.BONUS.filter(([k]) => soma[k]).map(([k,r]) =>
      `${r} ${soma[k] > 0 ? "+" : ""}${soma[k]}`);
    palco.innerHTML = `
      <div class="itens-topo">
        <span class="peso ${peso > max ? "demais" : ""}">peso ${peso} de ${max}</span>
        ${ativos.length ? `<span class="equipado-soma">equipado: ${seg(ativos.join(" · "))}</span>` : ""}
      </div>
      <div class="lista">${lista.length ? lista.map((it,i) => {
        const b = I.BONUS.filter(([k]) => it.bonus && it.bonus[k])
          .map(([k,r]) => `${r} ${it.bonus[k] > 0 ? "+" : ""}${it.bonus[k]}`);
        const tp = I.TIPOS[it.tipo] || I.TIPOS.comum;
        return `<div class="item-fic ${it.equipado ? "on" : ""} t-${seg(it.tipo || "comum")}">
          <div class="cabeca-i">
            <b>${(it.qtd||1) > 1 ? `[${it.qtd}] ` : ""}${seg(it.nome)}${it.tipo && it.tipo !== "comum"
              ? `<span class="selo-tipo">${seg(tp.rotulo)}</span>` : ""}${it.preso
              ? `<span class="selo-tipo preso">não sai</span>` : ""}</b>
            <span class="linha">Peso ${it.peso}${b.length ? " · " + seg(b.join(" · ")) : ""}</span>
            ${it.efeito ? `<em>${seg(it.efeito)}</em>` : ""}
          </div>
          <div class="acoes-i">
            ${b.length && !it.preso ? `<button class="botao peq ${it.equipado ? "" : "calado"}" type="button" data-equipar="${i}">
              ${it.equipado ? "Equipado" : "Equipar"}</button>` : ""}
            <button class="botao peq calado" type="button" data-copiar-item="${i}">Copiar código</button>
            <button class="botao peq perigo" type="button" data-tirar-item="${i}">Tirar</button>
          </div></div>`;}).join("")
        : `<p class="nada-itens">Nenhum item ainda. Cole um código aí embaixo.</p>`}</div>

      <div class="item-rapido" style="display:flex;gap:6px;flex-wrap:wrap;align-items:end;margin:10px 0">
        <label style="flex:1;min-width:140px"><small>Item</small><br><input id="ir-nome" type="text" placeholder="Machado de duas mãos" style="width:100%"></label>
        <label><small>Peso</small><br><input id="ir-peso" type="number" min="0" value="0" style="width:4.5em"></label>
        <label><small>Qtd</small><br><input id="ir-qtd" type="number" min="1" value="1" style="width:4.5em"></label>
        <button class="botao" type="button" id="ir-add">+ Item</button>
        <label style="margin-left:auto"><small>Moeda</small><br><input id="ir-moeda" type="number" value="${+(ficha.salva.moeda||0)}" style="width:6em"></label>
      </div>
      <details class="colar-item">
        <summary>Colar uma lista de itens</summary>
        <p class="explica-i">Escreve do jeito normal, um por linha ou separado por <b>;</b>:
          <code>Machado de duas mãos, peso 2; [3] Orbe de retorno, peso 1</code>. O código JSON do Mestre também funciona.</p>
        <textarea id="item-json" rows="3" spellcheck="false"
          placeholder="Machado de duas mãos (Ragnir), peso 2; Bolsa com mantimentos, peso 1"></textarea>
        <p class="aviso-i" id="item-aviso"></p>
        <div class="acoes-i">
          <button class="botao" type="button" id="item-add">Adicionar</button>
          <button class="botao calado" type="button" id="item-exemplo">Pôr um exemplo</button>
          ${lista.length ? `<button class="botao calado" type="button" id="item-copiar-tudo">Copiar os ${lista.length}</button>` : ""}
        </div>
        <p class="explica-i"><b>tipo</b> aceita <code>bencao</code> ou <code>maldicao</code>
          (sem nada, é item comum). Bônus negativo é malefício e funciona igual:
          <code>"defesa":-2</code>. Maldição com <code>"preso":true</code> entra equipada
          e <b>não sai sozinha</b>: tirar é cena de mesa. Pra soltar, o Mestre digita
          <code>QUEBRADA</code> no Tirar — ou, se quiser uma palavra só dele, põe
          <code>"chave":"palavra"</code> no código e revela quando a Maldição cair.
          A ficha guarda a chave embaralhada.</p>
        <p class="explica-i">Campos que a ficha entende em <b>bonus</b>:
          ${I.BONUS.map(([k,r]) => `<code>${k}</code> (${r.toLowerCase()})`).join(" · ")}.
          Qualquer outro efeito vai em <b>efeito</b>, como texto — quem aplica é o Mestre.</p>
      </details>`;
  }
  function salvarItens(){
    const Arm = window.RSS.Arm;
    if(Arm && ficha.salva) Arm.salvar(ficha.salva);
    pintarItens(); derivados(true);
  }
  async function copiar(texto, botao){
    try{ await navigator.clipboard.writeText(texto); }
    catch{ /* clipboard bloqueado (file://, http) — cai no jeito antigo */
      const t = document.createElement("textarea");
      t.value = texto; t.style.position = "fixed"; t.style.opacity = "0";
      document.body.append(t); t.select();
      try{ document.execCommand("copy"); }catch{}
      t.remove();
    }
    if(botao){ const antes = botao.textContent; botao.textContent = "Copiado"; 
      setTimeout(() => { botao.textContent = antes; }, 1400); }
  }
  document.addEventListener("click", ev => {
    const I = window.RSS.Itens, lista = itensDaFicha();
    let el;
    if((el = ev.target.closest("[data-equipar]")) && lista){
      const it = lista[+el.dataset.equipar]; it.equipado = !it.equipado; return salvarItens(); }
    if((el = ev.target.closest("[data-tirar-item]")) && lista){
      const it = lista[+el.dataset.tirarItem];
      /* Item preso não sai por botão. É o que separa uma Maldição de um
         item ruim: item ruim você larga. */
      if(it.preso){
        /* Sem servidor, quem "tira" é uma palavra. Com chave: a que o Mestre
           escolheu ao criar a Maldição. Sem chave: QUEBRADA, que o Mestre
           digita na hora em que a Maldição cai na mesa. */
        const resp = prompt(`"${it.nome}" é Maldição presa.\n\n` + (it.trava
          ? `Ela só sai com a palavra que o Mestre revela quando a Maldição é quebrada na mesa.\n\nPalavra:`
          : `Tirar é cena de mesa — ritual, troca, alguém pagando por você. ` +
            `Quando a Maldição for quebrada, o Mestre escreve QUEBRADA aqui.`));
        if(resp === null) return;
        const certo = it.trava ? I.travar(resp) === it.trava
          : resp.trim().toLowerCase() === "quebrada";
        if(!certo){ alert(`Não foi. "${it.nome}" continua na ficha.`); return; }
        lista.splice(+el.dataset.tirarItem, 1); return salvarItens();
      }
      if(!confirm(`Tirar "${it.nome}" da ficha?`)) return;
      lista.splice(+el.dataset.tirarItem, 1); return salvarItens(); }
    if((el = ev.target.closest("[data-copiar-item]")) && lista){
      return copiar(I.paraTexto(lista[+el.dataset.copiarItem]), el); }
    if((el = ev.target.closest("#item-copiar-tudo")) && lista){
      return copiar(I.paraTexto(lista), el); }
    if(ev.target.closest("#item-exemplo")){
      const cx = document.getElementById("item-json");
      cx.value = I.paraTexto([
        { nome:"Colete do Olho", peso:2,
          efeito:"Doado pelo José Carlos. Cheira a arquivo velho.",
          bonus:{ defesa:2, reducao:1 }, equipado:true },
        { nome:"Bênção da Vigília", tipo:"bencao",
          efeito:"Uma noite por mês você escuta quem morreu ali.",
          bonus:{ reserva:4 } },
        { nome:"Anel do Dedo Torto", tipo:"maldicao", preso:true,
          efeito:"Não sai. Você sente a direção da mata, sempre.",
          bonus:{ reducao:2, defesa:-2, iniciativa:-1 } },
      ], true);
      cx.focus(); return; }
    if(ev.target.closest("#ir-add") && lista){
      const n = document.getElementById("ir-nome");
      const it = I.normalizar({ nome:n.value, peso:+document.getElementById("ir-peso").value, qtd:+document.getElementById("ir-qtd").value });
      if(!it){ n.focus(); return; }
      lista.push(it); return salvarItens(); }
    if(ev.target.closest("#item-add") && lista){
      const cx = document.getElementById("item-json");
      const aviso = document.getElementById("item-aviso");
      const r = I.lerTexto(cx.value);
      if(r.erro){ aviso.textContent = r.erro; aviso.className = "aviso-i ruim"; return; }
      lista.push(...r.itens);
      cx.value = "";
      salvarItens();
      const a2 = document.getElementById("item-aviso");
      if(a2){ a2.textContent = r.itens.length === 1
        ? `"${r.itens[0].nome}" entrou na ficha.`
        : `${r.itens.length} itens entraram na ficha.`;
        a2.className = "aviso-i bom"; }
      return; }
  });
  document.addEventListener("change", ev => {
    if(ev.target.id === "ir-moeda" && ficha.salva){ ficha.salva.moeda = +ev.target.value || 0; window.RSS.Arm.salvar(ficha.salva); const m = document.getElementById("rs-moeda"); if (m) m.textContent = ficha.salva.moeda; }
  });
  document.addEventListener("keydown", ev => {
    if(ev.key === "Enter" && ev.target.id === "ir-nome"){ const b = document.getElementById("ir-add"); if(b) b.click(); }
  });
  pintarItens();

  /* O botão de trocar Cartoon ↔ Dark Fantasy existia no HTML e nunca era
     preenchido. Duas razões, uma em cima da outra: nenhum script desta
     página chamava botao(), e window.RSS.Tema aqui é o Tema DA CÂMARA (a
     pele), não este. Por isso vem de window.TabulaTema. */
  (function(){
    const T = window.TabulaTema, slot = document.getElementById("troca-tema");
    if(slot && T) slot.innerHTML = T.botao();
    /* O padrão é o do site (Dark Fantasy). O Cartoon existe aqui, mas só
       quando a pessoa pede — antes ele era o padrão e a ficha abria numa
       cor diferente do resto. */
    if(T) T.aplicar(T.escolhido() || (window.RSS.CONFIG && window.RSS.CONFIG.temaPadrao) || "escuro", false);
  })();

  $("#nivel").addEventListener("click", e => { e.stopPropagation(); subirNivel(); });
}};
})();

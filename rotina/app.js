const $ = (id) => document.getElementById(id);
const CHAVE = "rotina:v1";

const ICONES = {
  notebook: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M2 20h20"/>',
  celular: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  prato: '<path d="M7 2v20M4 2v5a3 3 0 0 0 6 0V2M17 22V2c-2.500 1-4 4-4 8 0 2 1.500 3 4 3"/>',
  folha: '<path d="M5 19C4 10 9 4 20 4c0 11-6 16-15 15zM4 21l9-10"/>',
  lista: '<path d="M10 6h11M10 12h11M10 18h11M3 6l1.500 1.500L7 5M3 12l1.500 1.500L7 11M3 18l1.500 1.500L7 17"/>',
  lua: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>',
  bola: '<circle cx="12" cy="12" r="9.500"/><path d="M12 7.500l4.300 3.100-1.600 5h-5.400l-1.600-5zM12 7.500v-5M16.300 10.600l4.800-1.500M14.700 15.600l3 4M9.300 15.600l-3 4M7.700 10.600L2.900 9.100"/>',
  igreja: '<path d="M12 1.500v6M9.500 3.500h5M12 7.500l6 5V22H6v-9.500zM10 22v-4a2 2 0 0 1 4 0v4"/>',
  agenda: '<rect x="3" y="5" width="18" height="16" rx="2.500"/><path d="M3 10h18M8 2v5M16 2v5"/>',
  ajustes: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/>',
  check: '<path d="M4.500 12.500l5 5L19.500 7"/>',
  lapis: '<path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19z"/>',
  fechar: '<path d="M5 5l14 14M19 5L5 19"/>',
};
const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[n]}</svg>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const iconeDeCompromisso = (nome) => /futebol|jogo/i.test(nome) ? "bola" : /igreja|culto|missa/i.test(nome) ? "igreja" : "agenda";

const FASES = {
  manha: ["manha", "sol", "Sem celular de trabalho"],
  bloco1: ["trabalho"], bloco2: ["trabalho"],
  almoco: ["descanso", "prato", "Pausa com a família"],
  livre: ["descanso", "folha", "Sem trabalho"],
  revisao: ["noite", "lista", "15 min · o passo de amanhã"],
  sono: ["noite", "lua"],
  compromisso: ["compromisso"],
};

/* ---------- dados ---------- */
let cfg = carregar();
let editando = false; // editando o entregável de hoje

function carregar() {
  const base = structuredClone(PADRAO);
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    return salvo ? { ...base, ...salvo } : base;
  } catch { return base; }
}
function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(cfg)); }
  catch { alert("Não deu para salvar: o armazenamento do navegador está cheio ou bloqueado."); }
}
function registro(data) {
  const dias = cfg.dias[cfg.perfil];
  return (dias[chave(data)] ??= { feitos: {}, entregavel: "" });
}

/* ---------- tela ---------- */
function icone(item, pessoa) {
  if (item.tipo === "compromisso") return iconeDeCompromisso(item.nome);
  return aparelho(item.tipo, pessoa)?.toLowerCase() ?? FASES[item.tipo][1];
}

function desenhar() {
  $("quem").hidden = !!cfg.perfil;
  $("app").hidden = !cfg.perfil;
  if (!cfg.perfil) return;

  const eu = cfg.perfil, outro = eu === "vitor" ? "julia" : "vitor";
  const { data, t } = momento(new Date());
  const dia = montarDia(cfg, eu, data), reg = registro(data);
  const { atual, ate, proximo } = agoraEProximo(dia, t);
  const foco = document.activeElement?.dataset?.foco;

  document.body.dataset.fase = FASES[atual.tipo][0];
  $("data").textContent = `${DIAS[data.getDay()]}, ${data.getDate()} ${data.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}`;
  $("ajustes").innerHTML = ic("ajustes");

  /* agora */
  const trabalho = FASES[atual.tipo][0] === "trabalho";
  const sub = trabalho ? reg.entregavel : atual.tipo === "sono" ? "Acordar às " + cfg.horas.manha : FASES[atual.tipo][2];
  const feito = !!reg.feitos[atual.id];
  const parte = (p) => {
    const i = itemEm(montarDia(cfg, p, data), t);
    return `<div class="${p === eu ? "eu" : ""}">${PESSOAS[p]}<b>${ic(icone(i, p))}<span>${esc(aparelho(i.tipo, p) ?? i.nome)}</span></b></div>`;
  };
  $("agora").innerHTML = `
    <div class="quando"><span>Agora</span>${ate && atual.tipo !== "sono" ? `<span>até ${paraHora(ate)} · faltam ${duracao(ate - t)}</span>` : ""}</div>
    <div><p class="titulo ${atual.nome.length > 11 ? "longo" : ""}">${esc(atual.nome)}</p>${sub ? `<p class="sub">${esc(sub)}</p>` : ""}</div>
    ${trabalho ? `<div class="dupla">${parte(eu)}${parte(outro)}</div>` : ""}
    ${atual.tipo === "sono" ? "" : `<button class="feito" data-marcar="${esc(atual.id)}" data-foco="hero" aria-pressed="${feito}">${feito ? ic("check") + "Feito" : "Concluir"}</button>`}`;

  /* próximo: à noite, é acordar */
  const p = !proximo || proximo.tipo === "sono" ? (atual.tipo === "sono" ? null : { ...SONO, ini: ate })
    : atual.tipo === "sono" && proximo.id === "manha" ? { ...proximo, nome: "Acordar" } : proximo;
  const prox = p ?? { tipo: "manha", nome: "Acordar", ini: dia.acordar };
  const ap = aparelho(prox.tipo, eu);
  $("proximo").innerHTML = `<span class="rotulo">Depois</span><time>${paraHora(prox.ini)}</time><span class="nome">${esc(prox.nome)}${ap ? " · " + ap : ""}</span>${ic(icone(prox, eu))}`;

  /* progresso */
  const itens = checklist(dia);
  const ids = itens.map((i) => i.id).concat(reg.entregavel && !dia.folga ? ["entregavel"] : []);
  const n = ids.filter((id) => reg.feitos[id]).length;
  $("progresso").innerHTML = `<div class="placar"><span>${n === ids.length ? "Dia completo" : "Hoje"}</span><span>${n} de ${ids.length}</span></div>
    <div class="barra" role="progressbar" aria-label="Progresso do dia" aria-valuemin="0" aria-valuemax="${ids.length}" aria-valuenow="${n}"><i style="width:${(n / ids.length) * 100}%"></i></div>`;

  /* entregável: um por dia */
  const caixa = `<span class="caixa">${ic("check")}</span>`;
  if (!$("entregavel").contains(document.activeElement) || document.activeElement.tagName !== "INPUT") {
    $("entregavel").innerHTML = dia.folga ? "" : `<h2>Entregável do dia</h2>` + (reg.entregavel && !editando
      ? `<div class="cartao"><button class="item" role="checkbox" aria-checked="${!!reg.feitos.entregavel}" data-marcar="entregavel" data-foco="entregavel">${caixa}<span class="nome">${esc(reg.entregavel)}</span></button>
         <button class="redondo" data-editar aria-label="Editar entregável">${ic("lapis")}</button></div>`
      : campo("hoje", "Uma coisa só", reg.entregavel, "Entregável do dia"));
    $("entregavel").hidden = dia.folga;
  }

  /* checklist */
  $("lista").innerHTML = itens.map((i) => `
    <button class="item ${i.id === atual.id ? "atual" : ""}" role="checkbox" aria-checked="${!!reg.feitos[i.id]}" data-marcar="${esc(i.id)}" data-foco="l:${esc(i.id)}">
      ${caixa}<span class="nome">${esc(i.nome)}${aparelho(i.tipo, eu) ? " · " + aparelho(i.tipo, eu) : ""}</span>
      ${i.id === "acordar" ? "" : i.ini === null ? `<span class="hora">sem hora</span>` : `<time>${paraHora(i.ini)}</time>`}
    </button>`).join("");

  /* amanhã: aparece quando o trabalho acaba */
  const mostraAmanha = !dia.folga && t >= paraMin(cfg.horas.livre);
  $("amanha").hidden = !mostraAmanha;
  if (mostraAmanha && document.activeElement?.closest("#amanha") === null) {
    const d = proximoDiaDeTrabalho(cfg, data);
    const nome = chave(d) === chave(somaDias(data, 1)) ? "amanhã" : DIAS_LONGOS[d.getDay()];
    $("amanha").innerHTML = `<h2>Passo de ${nome}</h2>` + campo("amanha", "Começar por…", cfg.dias[eu][chave(d)]?.entregavel ?? "", "Passo de " + nome);
  }

  /* sequência das 07h: toque num dia para corrigir */
  const seq = sequencia(cfg.dias[eu], data);
  $("acordar").innerHTML = `<div class="seq"><strong>${seq}</strong><span>${seq === 1 ? "dia" : "dias seguidos"} acordando às ${cfg.horas.manha}</span></div>
    <div class="sete">${[6, 5, 4, 3, 2, 1, 0].map((k) => {
      const d = somaDias(data, -k), ok = !!cfg.dias[eu][chave(d)]?.feitos?.acordar;
      return `<button class="${k ? "" : "hoje"}" role="checkbox" aria-checked="${ok}" data-acordei="${k}" data-foco="a:${k}" aria-label="Acordei na hora: ${DIAS_LONGOS[d.getDay()]}">${caixa}${DIAS[d.getDay()]}</button>`;
    }).join("")}</div>`;

  /* semana */
  $("semana").innerHTML = `<div class="linha-titulo"><h2>Semana</h2><button data-abrir-ajustes>Editar</button></div>
    <div class="sete">${DIAS.map((nome, k) => {
      const evs = cfg.compromissos.filter((c) => c.dia === k).sort((a, b) => a.inicio.localeCompare(b.inicio));
      return `<div class="${k === data.getDay() ? "hoje" : ""}">${nome}${evs.map((c) =>
        `<span class="ev" role="img" aria-label="${esc(c.nome)} ${c.inicio || "sem hora"}">${ic(iconeDeCompromisso(c.nome))}${c.inicio || "—"}</span>`).join("")}
        ${k === cfg.folga ? `<span>folga</span>` : ""}</div>`;
    }).join("")}</div>`;

  if (foco) document.querySelector(`[data-foco="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}

function campo(id, dica, valor, rotulo) {
  return `<form class="campo" data-campo="${id}"><input maxlength="80" enterkeyhint="done" autocomplete="off" aria-label="${rotulo}" placeholder="${dica}" value="${esc(valor)}"><button aria-label="Salvar">${ic("check")}</button></form>`;
}

function guardarCampo(form) {
  const { data } = momento(new Date());
  const texto = form.querySelector("input").value.trim();
  const alvo = registro(form.dataset.campo === "hoje" ? data : proximoDiaDeTrabalho(cfg, data));
  if (texto !== alvo.entregavel) {
    alvo.entregavel = texto;
    if (!texto) delete alvo.feitos.entregavel;
    salvar();
  }
  if (form.dataset.campo === "hoje") editando = false;
}

/* ---------- toques ---------- */
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const { data } = momento(new Date());
  if (b.dataset.perfil) {
    cfg.perfil = b.dataset.perfil;
    navigator.storage?.persist?.();
  } else if (b.dataset.marcar || b.dataset.acordei) {
    const reg = registro(somaDias(data, -Number(b.dataset.acordei ?? 0)));
    const id = b.dataset.marcar ?? "acordar";
    if (reg.feitos[id]) delete reg.feitos[id]; else reg.feitos[id] = true;
  } else if ("editar" in b.dataset) {
    editando = true;
    desenhar();
    const campoTexto = $("entregavel").querySelector("input");
    campoTexto.focus();
    campoTexto.select();
    return;
  } else if (b.id === "ajustes" || "abrirAjustes" in b.dataset) {
    desenharAjustes();
    $("painel").showModal();
    return;
  } else return;
  salvar();
  desenhar();
});

$("app").addEventListener("submit", (e) => {
  e.preventDefault();
  guardarCampo(e.target);
  document.activeElement.blur();
  desenhar();
});
// Sair do campo também salva: ninguém perde texto por não tocar no botão.
$("app").addEventListener("change", (e) => {
  const form = e.target.closest("form[data-campo]");
  if (form) guardarCampo(form);
});

/* ---------- ajustes ---------- */
function opcoes(pares, atual) {
  return pares.map(([v, r]) => `<option value="${v}" ${String(v) === String(atual) ? "selected" : ""}>${r}</option>`).join("");
}
function desenharAjustes() {
  const dias = DIAS_LONGOS.map((d, i) => [i, d]);
  $("painel").innerHTML = `
    <header class="topo"><h1>Ajustes</h1><button class="redondo" data-fechar aria-label="Fechar">${ic("fechar")}</button></header>
    <section><h2>Compromissos</h2>
      ${cfg.compromissos.map((c) => `<div class="comp" data-id="${esc(c.id)}">
        <div class="nome-comp"><label>Nome<input data-c="nome" maxlength="24" value="${esc(c.nome)}"></label>
          <button class="redondo" data-apagar aria-label="Apagar ${esc(c.nome)}">${ic("fechar")}</button></div>
        <label>Dia<select data-c="dia">${opcoes(dias, c.dia)}</select></label>
        <label>Quem<select data-c="quem">${opcoes([["ambos", "Os dois"], ["vitor", "Vitor"], ["julia", "Júlia"]], c.quem)}</select></label>
        <label>Começa<input type="time" data-c="inicio" value="${c.inicio}"></label>
        <label>Termina<input type="time" data-c="fim" value="${c.fim}"></label>
      </div>`).join("")}
      <button class="adicionar" data-novo>Adicionar compromisso</button>
    </section>
    <section><h2>Horários</h2>
      <div class="grade">${Object.entries(NOMES_BLOCOS).map(([k, r]) => `<label>${r}<input type="time" data-h="${k}" value="${cfg.horas[k]}"></label>`).join("")}</div>
      <p class="erro" id="erro" role="alert"></p>
    </section>
    <section class="grade"><label>Dia sem trabalho<select data-g="folga">${opcoes(dias, cfg.folga)}</select></label>
      <label>Este celular é de<select data-g="perfil">${opcoes(Object.entries(PESSOAS), cfg.perfil)}</select></label></section>`;
}

$("painel").addEventListener("change", (e) => {
  const el = e.target, { c: campoC, h, g } = el.dataset;
  if (campoC) {
    const c = cfg.compromissos.find((x) => x.id === el.closest(".comp").dataset.id);
    const dur = c.inicio && c.fim ? paraMin(c.fim) - paraMin(c.inicio) : 90;
    if (campoC === "nome") c.nome = el.value.trim() || c.nome;
    else c[campoC] = campoC === "dia" ? Number(el.value) : el.value;
    // Mudar o início mantém a duração; fim vazio ou antes do início volta para 1h30.
    if (!c.inicio) c.fim = "";
    else if (campoC === "inicio") c.fim = paraHora(paraMin(c.inicio) + dur);
    else if (!c.fim || paraMin(c.fim) <= paraMin(c.inicio)) c.fim = paraHora(paraMin(c.inicio) + 90);
    const card = el.closest(".comp");
    card.querySelector('[data-c="fim"]').value = c.fim;
    card.querySelector('[data-c="nome"]').value = c.nome;
  } else if (h) {
    const novas = { ...cfg.horas };
    $("painel").querySelectorAll("[data-h]").forEach((i) => { novas[i.dataset.h] = i.value; });
    const ok = horasEmOrdem(novas);
    $("erro").textContent = ok ? "" : "Não salvo: cada horário precisa vir depois do anterior.";
    if (!ok) return;
    cfg.horas = novas;
  } else if (g) cfg[g] = g === "folga" ? Number(el.value) : el.value;
  salvar();
  desenhar();
});
$("painel").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if ("fechar" in b.dataset) return $("painel").close();
  if ("apagar" in b.dataset) {
    const id = b.closest(".comp").dataset.id, c = cfg.compromissos.find((x) => x.id === id);
    if (!confirm(`Apagar ${c.nome} de ${DIAS_LONGOS[c.dia]}?`)) return;
    cfg.compromissos = cfg.compromissos.filter((x) => x.id !== id);
  } else if ("novo" in b.dataset) {
    cfg.compromissos.push({ id: "n" + Date.now(), nome: "Compromisso", dia: momento(new Date()).data.getDay(), inicio: "18:00", fim: "19:30", quem: "ambos" });
  } else return;
  salvar();
  desenharAjustes();
  desenhar();
  if ("novo" in b.dataset) {
    const nome = [...$("painel").querySelectorAll('[data-c="nome"]')].at(-1);
    nome.focus();
    nome.select();
  }
});

/* ---------- app ---------- */
let convite = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); convite = e; $("instalar").hidden = false; });
addEventListener("appinstalled", () => { $("instalar").hidden = true; });
$("instalar").addEventListener("click", () => { convite?.prompt(); $("instalar").hidden = true; });

document.addEventListener("visibilitychange", () => { if (!document.hidden) desenhar(); });
setInterval(() => { if (!document.hidden) desenhar(); }, 15000);
navigator.serviceWorker?.register("sw.js");
desenhar();

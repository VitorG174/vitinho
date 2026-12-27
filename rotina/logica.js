// Regras da rotina, sem tela. Horas em minutos; o dia vira às 04h,
// para que marcar algo depois da meia-noite ainda conte no dia certo.
const VIRADA = 4 * 60;
const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const DIAS_LONGOS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const PESSOAS = { vitor: "Vitor", julia: "Júlia" };

const PADRAO = {
  perfil: null,
  folga: 0,
  horas: { manha: "07:00", bloco1: "08:00", almoco: "12:00", bloco2: "14:00", livre: "17:00", revisao: "21:00" },
  compromissos: [
    { id: "igreja", nome: "Igreja", dia: 0, inicio: "", fim: "", quem: "ambos" },
    { id: "fut-seg", nome: "Futebol", dia: 1, inicio: "19:00", fim: "20:30", quem: "vitor" },
    { id: "fut-ter", nome: "Futebol", dia: 2, inicio: "19:00", fim: "20:30", quem: "vitor" },
    { id: "fut-qua", nome: "Futebol", dia: 3, inicio: "16:00", fim: "17:30", quem: "vitor" },
    { id: "fut-qui", nome: "Futebol", dia: 4, inicio: "16:00", fim: "17:30", quem: "vitor" },
  ],
  dias: { vitor: {}, julia: {} },
};

const NOMES_BLOCOS = {
  manha: "Manhã leve", bloco1: "Bloco 1", almoco: "Almoço",
  bloco2: "Bloco 2", livre: "Tempo livre", revisao: "Revisão",
};

function paraMin(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const t = h * 60 + m;
  return t < VIRADA ? t + 1440 : t;
}
function paraHora(min) {
  const m = ((min % 1440) + 1440) % 1440;
  return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
}
function duracao(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return h ? h + "h" + (m ? String(m).padStart(2, "0") : "") : m + " min";
}

// Data do dia da rotina (ao meio-dia, a salvo de horário de verão) e minuto atual.
function momento(agora) {
  let t = agora.getHours() * 60 + agora.getMinutes();
  const data = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(), 12);
  if (t < VIRADA) { t += 1440; data.setDate(data.getDate() - 1); }
  return { data, t };
}
function somaDias(data, n) {
  const d = new Date(data);
  d.setDate(d.getDate() + n);
  return d;
}
function chave(data) {
  return data.getFullYear() + "-" + String(data.getMonth() + 1).padStart(2, "0") + "-" + String(data.getDate()).padStart(2, "0");
}

function aparelho(bloco, pessoa) {
  if (bloco === "bloco1") return pessoa === "vitor" ? "Notebook" : "Celular";
  if (bloco === "bloco2") return pessoa === "vitor" ? "Celular" : "Notebook";
  return null;
}

// O dia de uma pessoa: blocos + compromissos. Compromisso tem prioridade sobre bloco.
function montarDia(cfg, pessoa, data) {
  const dia = data.getDay(), folga = dia === cfg.folga;
  const h = Object.fromEntries(Object.entries(cfg.horas).map(([k, v]) => [k, paraMin(v)]));
  const doDia = cfg.compromissos.filter((c) => c.dia === dia && (c.quem === "ambos" || c.quem === pessoa));
  const comp = doDia.filter((c) => c.inicio)
    .map((c) => ({ id: "c:" + c.id, tipo: "compromisso", nome: c.nome, ini: paraMin(c.inicio), fim: paraMin(c.fim) }))
    .sort((a, b) => a.ini - b.ini);
  const semHora = doDia.filter((c) => !c.inicio).map((c) => ({ id: "c:" + c.id, tipo: "compromisso", nome: c.nome, ini: null }));

  // Compromisso que invade a revisão empurra a revisão para depois dele.
  let rev = h.revisao;
  for (const c of comp) if (c.ini < rev + 15 && c.fim > rev) rev = c.fim;

  const ordem = folga ? ["manha", "almoco", "bloco2"] : ["manha", "bloco1", "almoco", "bloco2", "livre"];
  const blocos = ordem.map((id, i) => {
    const tipo = folga && id === "bloco2" ? "livre" : id;
    return { id: tipo, tipo, nome: NOMES_BLOCOS[tipo], ini: h[id], fim: i + 1 < ordem.length ? h[ordem[i + 1]] : rev };
  });
  if (!folga) blocos.push({ id: "revisao", tipo: "revisao", nome: "Revisão", ini: rev, fim: rev + 15 });
  return { folga, acordar: h.manha, blocos, comp, semHora };
}

const SONO = { id: "sono", tipo: "sono", nome: "Descansar" };

function itemEm(dia, t) {
  return dia.comp.find((c) => t >= c.ini && t < c.fim) || dia.blocos.find((b) => t >= b.ini && t < b.fim) || SONO;
}

// { atual, ate, proximo }: "ate" é quando a tarefa muda de fato.
function agoraEProximo(dia, t) {
  const atual = itemEm(dia, t);
  const marcos = [...dia.comp, ...dia.blocos].flatMap((i) => [i.ini, i.fim]).filter((m) => m > t).sort((a, b) => a - b);
  for (const m of marcos) {
    const prox = itemEm(dia, m);
    if (prox.id === atual.id) continue;
    return { atual, ate: m, proximo: { ...prox, ini: m } };
  }
  return { atual, ate: null, proximo: null };
}

// Itens com caixa para marcar, em ordem de horário.
function checklist(dia) {
  const cobertos = (b) => dia.comp.some((c) => c.ini <= b.ini && c.fim >= b.fim);
  const itens = [...dia.blocos.filter((b) => !cobertos(b)), ...dia.comp].sort((a, b) => a.ini - b.ini);
  return [
    { id: "acordar", tipo: "acordar", nome: "Acordei às " + paraHora(dia.acordar), ini: dia.acordar },
    ...dia.semHora,
    ...itens,
  ];
}

// Dias seguidos com "acordar" marcado. Hoje ainda sem marca não quebra a sequência.
function sequencia(dias, hoje) {
  const ok = (d) => !!dias[chave(d)]?.feitos?.acordar;
  let d = ok(hoje) ? hoje : somaDias(hoje, -1), n = 0;
  while (ok(d)) { n++; d = somaDias(d, -1); }
  return n;
}

function proximoDiaDeTrabalho(cfg, data) {
  let d = somaDias(data, 1);
  if (d.getDay() === cfg.folga) d = somaDias(d, 1);
  return d;
}

function horasEmOrdem(horas) {
  const v = ["manha", "bloco1", "almoco", "bloco2", "livre", "revisao"].map((k) => horas[k] && paraMin(horas[k]));
  return v.every((x, i) => x && (i === 0 || x > v[i - 1]));
}

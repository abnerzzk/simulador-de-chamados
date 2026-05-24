var sel = {
  servico: null,
  local: null,
  horario: null
};

var historico = [];
var STORAGE_KEY = "porto_simulador_historico";
var THEME_KEY = "porto_simulador_tema";
var filtroHistorico = "todos";
var editIndex = null;
var riskAnimationFrame = null;
var currentRiskScore = 0;

var labelsPrioridade = {
  alta: "ALTA",
  media: "MÉDIA",
  baixa: "BAIXA"
};

var labelsServico = {
  acidente: "Acidente",
  guincho: "Guincho",
  "pane seca": "Pane seca",
  chaveiro: "Chaveiro",
  "troca de pneu": "Troca de pneu",
  "socorro mecanico": "Socorro mecânico"
};

var labelsLocal = {
  "via publica": "Via pública",
  garagem: "Garagem",
  residencia: "Residência",
  estacionamento: "Estacionamento"
};

var labelsHorario = {
  dia: "Dia",
  noite: "Noite"
};

document.addEventListener("DOMContentLoaded", function() {
  carregarTema();
  carregarHistorico();

  document.getElementById("cliente").addEventListener("input", checkReady);
  document.getElementById("btn-classificar").addEventListener("click", classificar);
  document.getElementById("btn-resetar").addEventListener("click", resetar);
  document.getElementById("btn-novo").addEventListener("click", novoChamado);
  document.getElementById("btn-exportar").addEventListener("click", exportarRelatorio);
  document.getElementById("btn-theme").addEventListener("click", alternarTema);
  document.getElementById("historico-lista").addEventListener("click", acaoHistorico);

  document.querySelectorAll(".filter-btn").forEach(function(btn) {
    btn.addEventListener("click", function() {
      setFiltroHistorico(btn.dataset.filter);
    });
  });

  document.querySelectorAll(".opt-btn").forEach(function(btn) {
    btn.addEventListener("click", function() {
      selectOpt(btn.dataset.field, btn);
    });
  });

  mostrarPlaceholderResultado();
  atualizarHistorico();
  atualizarPainel();
});

function selectOpt(field, btn) {
  btn.parentElement.querySelectorAll(".opt-btn").forEach(function(b) {
    b.classList.remove("selected");
  });

  btn.classList.add("selected");
  sel[field] = btn.dataset.val;
  checkReady();
}

function checkReady() {
  var nome = document.getElementById("cliente").value.trim();
  var pronto = !!(nome && sel.servico && sel.local && sel.horario);

  document.getElementById("btn-classificar").disabled = !pronto;
  atualizarMensagemFormulario(nome, pronto);
  atualizarPainel();
}

function atualizarMensagemFormulario(nome, pronto) {
  var hint = document.getElementById("form-hint");
  var faltando = [];

  if (!nome) faltando.push("cliente");
  if (!sel.servico) faltando.push("serviço");
  if (!sel.local) faltando.push("local");
  if (!sel.horario) faltando.push("horário");

  hint.classList.toggle("ready", pronto);
  hint.textContent = pronto
    ? "Tudo pronto para classificar o chamado."
    : "Falta preencher: " + faltando.join(", ") + ".";
}

function atualizarPainel() {
  var nome = document.getElementById("cliente").value.trim();
  var preenchidos = [nome, sel.servico, sel.local, sel.horario].filter(Boolean).length;
  var porcentagem = preenchidos * 25;
  var analise = obterAnalise(sel.servico, sel.local, sel.horario);
  var plano = preenchidos === 0 ? { tempo: "--", equipe: "--", canal: "Central 24h" } : obterPlano(analise.prioridade);

  document.getElementById("progress-value").textContent = porcentagem + "%";
  document.getElementById("progress-fill").style.width = porcentagem + "%";

  atualizarStep("step-cliente", !!nome);
  atualizarStep("step-servico", !!sel.servico);
  atualizarStep("step-local", !!sel.local);
  atualizarStep("step-horario", !!sel.horario);

  document.getElementById("sum-cliente").textContent = nome || "Aguardando";
  document.getElementById("sum-servico").textContent = sel.servico ? labelsServico[sel.servico] : "Não selecionado";
  document.getElementById("sum-local").textContent = sel.local ? labelsLocal[sel.local] : "Não selecionado";
  document.getElementById("sum-horario").textContent = sel.horario ? labelsHorario[sel.horario] : "Não selecionado";

  atualizarRisco(analise);
  document.getElementById("dispatch-time").textContent = plano.tempo;
  document.getElementById("dispatch-team").textContent = plano.equipe;
  document.getElementById("dispatch-channel").textContent = plano.canal;
  atualizarLinhaDecisao(analise);
}

function atualizarStep(id, pronto) {
  document.getElementById(id).classList.toggle("done", pronto);
}

function atualizarRisco(analise) {
  var card = document.getElementById("priority-card");

  card.classList.remove("risk-alta", "risk-media", "risk-baixa");
  card.classList.add("risk-" + analise.prioridade);

  animarRisco(analise.pontos);
  document.getElementById("risk-title").textContent = analise.titulo;
  document.getElementById("risk-text").textContent = analise.texto;
}

function animarRisco(destino) {
  var el = document.getElementById("risk-score");
  var inicio = currentRiskScore;
  var inicioTempo = performance.now();
  var duracao = 420;

  window.cancelAnimationFrame(riskAnimationFrame);

  function tick(agora) {
    var progresso = Math.min((agora - inicioTempo) / duracao, 1);
    var suavizado = 1 - Math.pow(1 - progresso, 3);
    var valor = Math.round(inicio + (destino - inicio) * suavizado);

    el.textContent = valor;

    if (progresso < 1) {
      riskAnimationFrame = window.requestAnimationFrame(tick);
    } else {
      currentRiskScore = destino;
    }
  }

  riskAnimationFrame = window.requestAnimationFrame(tick);
}

function classificar() {
  var nome = document.getElementById("cliente").value.trim();
  var s = sel.servico;
  var l = sel.local;
  var h = sel.horario;
  var prioridade;
  var motivo;

  if (s === "acidente" || (l === "via publica" && h === "noite")) {
    prioridade = "alta";
    motivo = s === "acidente"
      ? "Acidente de trânsito exige atendimento imediato pela equipe de campo."
      : "Serviço em via pública durante a noite representa risco elevado ao cliente.";
  } else if ((s === "guincho" || s === "pane seca") && l === "via publica") {
    prioridade = "media";
    motivo = "Veículo parado em via pública durante o dia requer atendimento em tempo razoável.";
  } else {
    prioridade = "baixa";
    motivo = "Situação em local seguro - atendimento pode seguir o fluxo padrão.";
  }

  var chamado = {
    protocolo: editIndex === null ? gerarProtocolo() : historico[editIndex].protocolo,
    nome: nome,
    servicoVal: s,
    localVal: l,
    horarioVal: h,
    servico: labelsServico[s],
    local: labelsLocal[l],
    horario: labelsHorario[h],
    prioridade: prioridade,
    motivo: motivo,
    plano: obterPlano(prioridade)
  };

  mostrarResultado(chamado);

  if (editIndex === null) {
    historico.push(chamado);
  } else {
    historico[editIndex] = chamado;
    editIndex = null;
    document.getElementById("btn-classificar").textContent = "Classificar chamado";
  }

  salvarHistorico();
  atualizarHistorico();
  mostrarToast("Chamado " + chamado.protocolo + " classificado como " + labelsPrioridade[chamado.prioridade]);
}

function mostrarResultado(chamado) {
  var resultado = document.getElementById("resultado");
  var acoes = obterAcoes(chamado.prioridade);

  resultado.innerHTML =
    '<div class="result-card ticket-pop ' + chamado.prioridade + '">' +
      '<div class="ticket-top">' +
        '<div>' +
          '<span class="ticket-label">Protocolo</span>' +
          '<strong>' + chamado.protocolo + '</strong>' +
        '</div>' +
        '<span class="ticket-status">' + labelsPrioridade[chamado.prioridade] + '</span>' +
      '</div>' +
      '<div class="ticket-body">' +
        '<div class="result-client">' + escaparHTML(chamado.nome) + '</div>' +
        '<div class="result-detail">' + chamado.servico + " · " + chamado.local + " · " + chamado.horario + '</div>' +
        '<div class="result-reason">' + chamado.motivo + '</div>' +
      '</div>' +
      '<div class="result-plan">' +
        '<div class="result-plan-item"><span>Tempo</span><strong>' + chamado.plano.tempo + '</strong></div>' +
        '<div class="result-plan-item"><span>Equipe</span><strong>' + chamado.plano.equipe + '</strong></div>' +
        '<div class="result-plan-item"><span>Canal</span><strong>' + chamado.plano.canal + '</strong></div>' +
        '<div class="result-plan-item"><span>Status</span><strong>Aberto</strong></div>' +
      '</div>' +
      '<div class="action-list">' +
        acoes.map(function(acao, index) {
          return '<div class="action-item"><span>' + (index + 1) + '</span>' + acao + '</div>';
        }).join("") +
      '</div>' +
    '</div>';
}

function mostrarPlaceholderResultado() {
  document.getElementById("resultado").innerHTML =
    '<div class="empty-result">' +
      '<span class="empty-kicker">Resultado</span>' +
      '<strong>Aguardando classificação</strong>' +
      '<p>A prioridade aparecerá aqui quando o chamado estiver completo.</p>' +
    '</div>';
}

function atualizarHistorico() {
  var total = historico.length;
  var cnt = contarPrioridades();

  document.getElementById("total-chamados").textContent = total;
  document.getElementById("btn-exportar").disabled = historico.length === 0;
  atualizarGrafico(cnt, total);

  if (historico.length === 0) {
    document.getElementById("historico-area").style.display = "none";
    document.getElementById("historico-lista").innerHTML = "";
    document.getElementById("cnt-alta").textContent = 0;
    document.getElementById("cnt-media").textContent = 0;
    document.getElementById("cnt-baixa").textContent = 0;
    return;
  }

  document.getElementById("historico-area").style.display = "block";

  var lista = document.getElementById("historico-lista");
  var itens = historico.map(function(c, index) {
    return {
      chamado: c,
      index: index
    };
  }).filter(function(item) {
    return filtroHistorico === "todos" || item.chamado.prioridade === filtroHistorico;
  }).reverse();

  if (itens.length === 0) {
    lista.innerHTML = '<div class="hist-empty">Nenhum chamado neste filtro.</div>';
  } else {
    lista.innerHTML = itens.map(function(item) {
      var c = item.chamado;

    return '<div class="hist-item">' +
      '<div>' +
        '<div class="hist-name">' + escaparHTML(c.nome) + '</div>' +
        '<div class="hist-detail">' + c.protocolo + " · " + c.servico + " · " + c.local + '</div>' +
      '</div>' +
      '<div class="hist-side">' +
        '<span class="hist-badge ' + c.prioridade + '">' + labelsPrioridade[c.prioridade] + '</span>' +
        '<div class="hist-actions">' +
          '<button type="button" data-action="editar" data-index="' + item.index + '">Editar</button>' +
          '<button type="button" data-action="remover" data-index="' + item.index + '">Remover</button>' +
        '</div>' +
      '</div>' +
    '</div>';
    }).join("");
  }

  document.getElementById("cnt-alta").textContent = cnt.alta;
  document.getElementById("cnt-media").textContent = cnt.media;
  document.getElementById("cnt-baixa").textContent = cnt.baixa;
}

function atualizarGrafico(cnt, total) {
  var alta = total ? (cnt.alta / total) * 100 : 0;
  var media = total ? (cnt.media / total) * 100 : 0;
  var baixa = total ? (cnt.baixa / total) * 100 : 0;

  document.getElementById("chart-alta").style.width = alta + "%";
  document.getElementById("chart-media").style.width = media + "%";
  document.getElementById("chart-baixa").style.width = baixa + "%";
}

function setFiltroHistorico(filtro) {
  filtroHistorico = filtro;

  document.querySelectorAll(".filter-btn").forEach(function(btn) {
    btn.classList.toggle("active", btn.dataset.filter === filtro);
  });

  atualizarHistorico();
}

function acaoHistorico(event) {
  var btn = event.target.closest("[data-action]");

  if (!btn) return;

  var index = Number(btn.dataset.index);

  if (btn.dataset.action === "editar") {
    editarChamado(index);
  } else if (btn.dataset.action === "remover") {
    removerChamado(index);
  }
}

function editarChamado(index) {
  var chamado = historico[index];

  if (!chamado) return;

  editIndex = index;

  document.getElementById("cliente").value = chamado.nome;
  selecionarCampo("servico", chamado.servicoVal || buscarValor(labelsServico, chamado.servico));
  selecionarCampo("local", chamado.localVal || buscarValor(labelsLocal, chamado.local));
  selecionarCampo("horario", chamado.horarioVal || buscarValor(labelsHorario, chamado.horario));
  document.getElementById("btn-classificar").textContent = "Salvar alterações";

  mostrarResultado(chamado);
  checkReady();
  mostrarToast("Editando chamado " + chamado.protocolo);
}

function removerChamado(index) {
  var chamado = historico[index];

  if (!chamado) return;

  historico.splice(index, 1);

  if (editIndex === index) {
    limparFormulario();
  } else if (editIndex !== null && editIndex > index) {
    editIndex--;
  }

  salvarHistorico();
  atualizarHistorico();
  mostrarToast("Chamado " + chamado.protocolo + " removido");
}

function selecionarCampo(field, valor) {
  sel[field] = valor || null;

  document.querySelectorAll('.opt-btn[data-field="' + field + '"]').forEach(function(btn) {
    btn.classList.toggle("selected", btn.dataset.val === valor);
  });
}

function buscarValor(labels, texto) {
  var encontrado = null;

  Object.keys(labels).forEach(function(chave) {
    if (labels[chave] === texto) {
      encontrado = chave;
    }
  });

  return encontrado;
}

function resetar() {
  historico = [];
  salvarHistorico();
  limparFormulario();
  atualizarHistorico();
  mostrarToast("Histórico limpo com sucesso");
}

function novoChamado() {
  limparFormulario();
  mostrarToast("Campos prontos para um novo chamado");
}

function limparFormulario() {
  editIndex = null;
  document.getElementById("btn-classificar").textContent = "Classificar chamado";

  sel = {
    servico: null,
    local: null,
    horario: null
  };

  document.getElementById("cliente").value = "";

  document.querySelectorAll(".opt-btn").forEach(function(b) {
    b.classList.remove("selected");
  });

  mostrarPlaceholderResultado();
  checkReady();
}

function carregarHistorico() {
  try {
    var salvo = localStorage.getItem(STORAGE_KEY);
    historico = salvo ? JSON.parse(salvo).map(normalizarChamado) : [];
  } catch (erro) {
    historico = [];
  }
}

function normalizarChamado(chamado) {
  var servicoVal = chamado.servicoVal || buscarValor(labelsServico, chamado.servico);
  var localVal = chamado.localVal || buscarValor(labelsLocal, chamado.local);
  var horarioVal = chamado.horarioVal || buscarValor(labelsHorario, chamado.horario);
  var prioridade = chamado.prioridade || "baixa";

  return {
    protocolo: chamado.protocolo || gerarProtocolo(),
    nome: chamado.nome || "Cliente",
    servicoVal: servicoVal,
    localVal: localVal,
    horarioVal: horarioVal,
    servico: labelsServico[servicoVal] || chamado.servico || "Serviço",
    local: labelsLocal[localVal] || chamado.local || "Local",
    horario: labelsHorario[horarioVal] || chamado.horario || "Horário",
    prioridade: prioridade,
    motivo: chamado.motivo || "Chamado recuperado do histórico salvo.",
    plano: chamado.plano || obterPlano(prioridade)
  };
}

function salvarHistorico() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(historico));
  } catch (erro) {
    // O simulador continua funcionando mesmo se o navegador bloquear o armazenamento.
  }
}

function alternarTema() {
  var escuro = !document.body.classList.contains("dark-theme");

  aplicarTema(escuro ? "dark" : "light");
  mostrarToast(escuro ? "Tema escuro ativado" : "Tema claro ativado");
}

function carregarTema() {
  try {
    aplicarTema(localStorage.getItem(THEME_KEY) || "light");
  } catch (erro) {
    aplicarTema("light");
  }
}

function aplicarTema(tema) {
  var escuro = tema === "dark";

  document.body.classList.toggle("dark-theme", escuro);
  document.getElementById("btn-theme").querySelector("strong").textContent = escuro ? "Claro" : "Tema";

  try {
    localStorage.setItem(THEME_KEY, escuro ? "dark" : "light");
  } catch (erro) {
    // Preferência visual não é obrigatória para o simulador funcionar.
  }
}

function exportarRelatorio() {
  if (historico.length === 0) {
    mostrarToast("Nenhum chamado para exportar");
    return;
  }

  var cnt = contarPrioridades();
  var linhas = [
    "Porto Seguro - Assistência 24h",
    "Relatório de chamados da sessão",
    "Gerado em: " + new Date().toLocaleString("pt-BR"),
    "",
    "Totais",
    "Alta: " + cnt.alta,
    "Média: " + cnt.media,
    "Baixa: " + cnt.baixa,
    "",
    "Chamados"
  ];

  historico.forEach(function(c, index) {
    linhas.push(
      "",
      (index + 1) + ". " + c.protocolo,
      "Cliente: " + c.nome,
      "Serviço: " + c.servico,
      "Local: " + c.local,
      "Horário: " + c.horario,
      "Prioridade: " + labelsPrioridade[c.prioridade],
      "Tempo estimado: " + c.plano.tempo,
      "Equipe indicada: " + c.plano.equipe,
      "Motivo: " + c.motivo
    );
  });

  var blob = new Blob([linhas.join("\n")], { type: "text/plain;charset=utf-8" });
  var url = URL.createObjectURL(blob);
  var link = document.createElement("a");

  link.href = url;
  link.download = "relatorio-chamados-porto.txt";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  mostrarToast("Relatório exportado");
}

function contarPrioridades() {
  var cnt = {
    alta: 0,
    media: 0,
    baixa: 0
  };

  historico.forEach(function(c) {
    cnt[c.prioridade]++;
  });

  return cnt;
}

function atualizarLinhaDecisao(analise) {
  var lista = document.getElementById("decision-list");

  lista.innerHTML = analise.regras.map(function(regra) {
    return '<div class="decision-item ' + regra.tipo + '">' + regra.texto + '</div>';
  }).join("");
}

function obterAnalise(servico, local, horario) {
  if (!servico && !local && !horario) {
    return {
      prioridade: "baixa",
      pontos: 0,
      titulo: "Aguardando dados",
      texto: "A classificação será estimada conforme as opções forem selecionadas.",
      regras: [
        { tipo: "muted", texto: "Aguardando dados do chamado." }
      ]
    };
  }

  if (servico === "acidente") {
    return {
      prioridade: "alta",
      pontos: 96,
      titulo: "Risco alto provável",
      texto: "Acidente exige atendimento imediato e encaminhamento prioritário.",
      regras: [
        { tipo: "danger", texto: "Acidente de trânsito ativa prioridade alta." },
        { tipo: local === "via publica" ? "danger" : "warn", texto: local ? "Local informado: " + labelsLocal[local] + "." : "Local ainda não informado." },
        { tipo: horario === "noite" ? "danger" : "warn", texto: horario ? "Horário informado: " + labelsHorario[horario] + "." : "Horário ainda não informado." }
      ]
    };
  }

  if (local === "via publica" && horario === "noite") {
    return {
      prioridade: "alta",
      pontos: 90,
      titulo: "Risco alto provável",
      texto: "Via pública durante a noite aumenta a exposição do cliente.",
      regras: [
        { tipo: "danger", texto: "Via pública aumenta exposição do cliente." },
        { tipo: "danger", texto: "Atendimento noturno eleva o risco operacional." },
        { tipo: servico ? "warn" : "muted", texto: servico ? "Serviço informado: " + labelsServico[servico] + "." : "Serviço ainda não informado." }
      ]
    };
  }

  if ((servico === "guincho" || servico === "pane seca") && local === "via publica") {
    return {
      prioridade: "media",
      pontos: 64,
      titulo: "Risco médio provável",
      texto: "Veículo parado em via pública precisa de atendimento em tempo razoável.",
      regras: [
        { tipo: "warn", texto: labelsServico[servico] + " em via pública requer atenção." },
        { tipo: horario === "noite" ? "danger" : "good", texto: horario ? "Horário informado: " + labelsHorario[horario] + "." : "Horário ainda não informado." },
        { tipo: "warn", texto: "Prioridade média por possível impacto no trânsito." }
      ]
    };
  }

  if (local === "via publica" || horario === "noite") {
    return {
      prioridade: "media",
      pontos: 48,
      titulo: "Risco em observação",
      texto: "Há sinal de atenção, mas a prioridade final depende do serviço informado.",
      regras: [
        { tipo: local === "via publica" ? "warn" : "muted", texto: local ? "Local informado: " + labelsLocal[local] + "." : "Local ainda não informado." },
        { tipo: horario === "noite" ? "warn" : "muted", texto: horario ? "Horário informado: " + labelsHorario[horario] + "." : "Horário ainda não informado." },
        { tipo: servico ? "good" : "muted", texto: servico ? "Serviço informado: " + labelsServico[servico] + "." : "Serviço ainda não informado." }
      ]
    };
  }

  return {
    prioridade: "baixa",
    pontos: 26,
    titulo: "Risco baixo provável",
    texto: "O chamado aparenta estar em condição mais segura para atendimento padrão.",
    regras: [
      { tipo: "good", texto: local ? "Local informado: " + labelsLocal[local] + "." : "Local ainda não informado." },
      { tipo: horario ? "good" : "muted", texto: horario ? "Horário informado: " + labelsHorario[horario] + "." : "Horário ainda não informado." },
      { tipo: servico ? "good" : "muted", texto: servico ? "Serviço informado: " + labelsServico[servico] + "." : "Serviço ainda não informado." }
    ]
  };
}

function obterPlano(prioridade) {
  if (prioridade === "alta") {
    return {
      tempo: "Até 30 min",
      equipe: "Emergência",
      canal: "Prioritário"
    };
  }

  if (prioridade === "media") {
    return {
      tempo: "Até 60 min",
      equipe: "Campo",
      canal: "Central 24h"
    };
  }

  return {
    tempo: "Até 120 min",
    equipe: "Padrão",
    canal: "Central 24h"
  };
}

function gerarProtocolo() {
  var agora = new Date();
  var data = String(agora.getFullYear()).slice(2) +
    String(agora.getMonth() + 1).padStart(2, "0") +
    String(agora.getDate()).padStart(2, "0");
  var maior = historico.reduce(function(max, c) {
    var partes = (c.protocolo || "").split("-");
    var numero = Number(partes[2] || 0);

    return numero > max ? numero : max;
  }, 0);
  var numero = String(maior + 1).padStart(3, "0");

  return "PS-" + data + "-" + numero;
}

function obterAcoes(prioridade) {
  if (prioridade === "alta") {
    return [
      "Acionar equipe emergencial e manter contato ativo com o cliente.",
      "Confirmar ponto de referência e condições de segurança no local.",
      "Priorizar deslocamento da unidade mais próxima."
    ];
  }

  if (prioridade === "media") {
    return [
      "Registrar localização exata e melhor ponto de encontro.",
      "Encaminhar para equipe de campo dentro do SLA previsto.",
      "Monitorar retorno do prestador até a chegada."
    ];
  }

  return [
    "Registrar chamado no fluxo padrão de assistência.",
    "Confirmar disponibilidade do cliente para atendimento.",
    "Acompanhar status até conclusão do serviço."
  ];
}

function mostrarToast(texto) {
  var toast = document.getElementById("toast");

  toast.textContent = texto;
  toast.classList.add("show");

  window.clearTimeout(mostrarToast.timer);
  mostrarToast.timer = window.setTimeout(function() {
    toast.classList.remove("show");
  }, 2600);
}

function escaparHTML(texto) {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

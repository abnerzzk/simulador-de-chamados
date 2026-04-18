var sel = { servico: null, local: null, horario: null };
var historico = [];

function selectOpt(field, btn) {
  btn.parentElement.querySelectorAll('.opt-btn').forEach(function(b) { b.classList.remove('selected'); });
  btn.classList.add('selected');
  sel[field] = btn.dataset.val;
  checkReady();
}

function checkReady() {
  var nome = document.getElementById('cliente').value.trim();
  document.getElementById('btn-classificar').disabled = !(nome && sel.servico && sel.local && sel.horario);
}

function classificar() {
  var nome = document.getElementById('cliente').value.trim();
  var s = sel.servico, l = sel.local, h = sel.horario;
  var prioridade, motivo;

  if (s === 'acidente' || (l === 'via publica' && h === 'noite')) {
    prioridade = 'alta';
    motivo = s === 'acidente'
      ? 'Acidente de trânsito exige atendimento imediato pela equipe de campo.'
      : 'Serviço em via pública durante a noite representa risco elevado ao cliente.';
  } else if ((s === 'guincho' || s === 'pane seca') && l === 'via publica') {
    prioridade = 'media';
    motivo = 'Veículo parado em via pública durante o dia requer atendimento em tempo razoável.';
  } else {
    prioridade = 'baixa';
    motivo = 'Situação em local seguro — atendimento pode seguir o fluxo padrão.';
  }

  var labels = { alta: 'ALTA', media: 'MÉDIA', baixa: 'BAIXA' };
  var servicoLabel = s.charAt(0).toUpperCase() + s.slice(1);
  var localLabel = l.charAt(0).toUpperCase() + l.slice(1).replace('publica', 'pública');
  var horarioLabel = h === 'dia' ? 'Dia' : 'Noite';

  document.getElementById('resultado').innerHTML =
    '<div class="result-card ' + prioridade + '">' +
      '<div class="result-client">' + nome + '</div>' +
      '<div class="result-detail">' + servicoLabel + ' · ' + localLabel + ' · ' + horarioLabel + '</div>' +
      '<div class="result-badge">' + labels[prioridade] + '</div>' +
      '<div class="result-reason">' + motivo + '</div>' +
    '</div>';

  historico.push({ nome: nome, servico: servicoLabel, prioridade: prioridade });
  atualizarHistorico();
}

function atualizarHistorico() {
  document.getElementById('historico-area').style.display = 'block';
  var lista = document.getElementById('historico-lista');
  lista.innerHTML = historico.slice().reverse().map(function(c) {
    return '<div class="hist-item">' +
      '<div><div class="hist-name">' + c.nome + '</div><div class="hist-detail">' + c.servico + '</div></div>' +
      '<span class="hist-badge ' + c.prioridade + '">' + { alta:'ALTA', media:'MÉDIA', baixa:'BAIXA' }[c.prioridade] + '</span>' +
    '</div>';
  }).join('');

  var cnt = { alta: 0, media: 0, baixa: 0 };
  historico.forEach(function(c) { cnt[c.prioridade]++; });

  document.getElementById('cnt-alta').textContent = cnt.alta;
  document.getElementById('cnt-media').textContent = cnt.media;
  document.getElementById('cnt-baixa').textContent = cnt.baixa;
}

function resetar() {
  historico = [];
  document.getElementById('historico-area').style.display = 'none';
  document.getElementById('resultado').innerHTML = '';
  sel = { servico: null, local: null, horario: null };
  document.querySelectorAll('.opt-btn').forEach(function(b) { b.classList.remove('selected'); });
  document.getElementById('cliente').value = '';
  checkReady();
}
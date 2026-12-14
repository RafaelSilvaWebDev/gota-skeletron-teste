// Gota — controle das telas e do tema

// ---------- Abas ----------
const abas = document.querySelectorAll('.aba');

function mostrarTela(nome) {
  abas.forEach(aba => {
    if (aba.dataset.tela === nome) aba.setAttribute('aria-current', 'page');
    else aba.removeAttribute('aria-current');
  });
  document.querySelectorAll('.tela').forEach(tela => {
    tela.hidden = tela.id !== 'tela-' + nome;
  });
}

abas.forEach(aba => aba.addEventListener('click', () => mostrarTela(aba.dataset.tela)));

// ---------- Tema claro / escuro ----------
const botaoTema = document.getElementById('botao-tema');

function aplicarTema(tema) {
  if (tema === 'escuro') document.documentElement.dataset.tema = 'escuro';
  else delete document.documentElement.dataset.tema;
  botaoTema.textContent = tema === 'escuro' ? '☀' : '☾';
  botaoTema.setAttribute('aria-label', tema === 'escuro' ? 'Mudar para tema claro' : 'Mudar para tema escuro');
}

botaoTema.addEventListener('click', () => {
  const novo = document.documentElement.dataset.tema === 'escuro' ? 'claro' : 'escuro';
  aplicarTema(novo);
  try { localStorage.setItem('gota:tema', novo); } catch (e) { /* navegador sem armazenamento: só não lembra */ }
});

aplicarTema(document.documentElement.dataset.tema === 'escuro' ? 'escuro' : 'claro');

// ---------- Tela Hoje ----------
let dados = carregarDados();

function desenharHoje() {
  const total = totalDoDia(dados, diaDe(new Date()));
  const meta = dados.metaMl;
  // R05: porcentagem limitada a 100%
  const porcentagem = Math.min(100, Math.floor(total / meta * 100));
  const bateu = total >= meta;

  document.getElementById('total-hoje').textContent = `${total} ml`;
  document.getElementById('de-meta').textContent = `de ${meta} ml`;

  const barra = document.getElementById('barra');
  barra.setAttribute('aria-valuenow', porcentagem);
  barra.classList.toggle('batida', bateu);
  document.getElementById('barra-preenchida').style.width = porcentagem + '%';

  const falta = document.getElementById('falta');
  falta.textContent = bateu ? 'Meta batida!' : `faltam ${meta - total} ml`;
  falta.classList.toggle('batida', bateu);

  // Sem copos hoje, não há o que desfazer (o total nunca fica negativo)
  document.getElementById('botao-desfazer').disabled = total === 0;
}

document.getElementById('botao-copo').addEventListener('click', () => {
  registrarCopo(dados);
  desenharHoje();
});

document.getElementById('botao-desfazer').addEventListener('click', () => {
  desfazerCopo(dados);
  desenharHoje();
});

// ---------- Tela Ajustes ----------
const formMeta = document.getElementById('form-meta');
const campoMeta = document.getElementById('campo-meta');
const mensagemMeta = document.getElementById('mensagem-meta');

campoMeta.value = dados.metaMl;

formMeta.addEventListener('submit', evento => {
  evento.preventDefault();
  const valor = Number(campoMeta.value);
  if (salvarMeta(dados, valor)) {
    campoMeta.removeAttribute('aria-invalid');
    mensagemMeta.classList.remove('erro');
    mensagemMeta.textContent = 'Meta salva';
    desenharHoje();
  } else {
    campoMeta.setAttribute('aria-invalid', 'true');
    mensagemMeta.classList.add('erro');
    mensagemMeta.textContent = 'Escolha uma meta entre 500 e 5000 ml';
  }
});

// ---------- Tela Histórico ----------
function desenharHistorico() {
  const grafico = document.getElementById('grafico');
  const itens = ultimosSeteDias(dados).map(({ semana, total }) => {
    const altura = Math.min(100, Math.round(total / dados.metaMl * 100));
    const item = document.createElement('li');
    item.className = 'dia' + (total >= dados.metaMl ? ' batida' : '');
    item.setAttribute('aria-label', `${semana}: ${total} ml${total >= dados.metaMl ? ', meta batida' : ''}`);

    const coluna = document.createElement('div');
    coluna.className = 'dia-coluna';
    const barra = document.createElement('div');
    barra.className = 'dia-barra';
    barra.style.height = altura + '%';
    coluna.append(barra);

    const valor = document.createElement('span');
    valor.className = 'dia-total';
    valor.textContent = `${total} ml`;
    const nome = document.createElement('span');
    nome.className = 'dia-semana';
    nome.textContent = semana;

    item.append(valor, coluna, nome);
    return item;
  });
  grafico.replaceChildren(...itens);
}

// Redesenha o histórico sempre que a aba for aberta
document.querySelector('.aba[data-tela="historico"]').addEventListener('click', desenharHistorico);

limparAntigos(dados);
desenharHoje();
desenharHistorico();

// Gota — onde os dados ficam guardados (docs/2-especificacao/dados.md)
// Tudo fica no próprio navegador, na chave "gota:v1".

const CHAVE_DADOS = 'gota:v1';
const ML_POR_COPO = 250;      // R01
const META_PADRAO = 2000;     // R02

function dadosVazios() {
  return { metaMl: META_PADRAO, registros: [] };
}

// Um registro só vale se tiver data/hora em texto e uma quantidade positiva
function registroValido(registro) {
  return registro !== null && typeof registro === 'object'
    && typeof registro.quando === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(registro.quando)
    && typeof registro.ml === 'number' && registro.ml > 0;
}

// Lê os dados salvos. Se estiverem corrompidos, aproveita o que for válido e nunca quebra.
function carregarDados() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_DADOS));
    if (!salvo || typeof salvo !== 'object') return dadosVazios();
    return {
      metaMl: metaValida(salvo.metaMl) ? salvo.metaMl : META_PADRAO,
      registros: Array.isArray(salvo.registros) ? salvo.registros.filter(registroValido) : []
    };
  } catch (erro) {
    return dadosVazios();
  }
}

function salvarDados(dados) {
  localStorage.setItem(CHAVE_DADOS, JSON.stringify(dados));
}

// "2026-12-14" no horário do aparelho (R03)
function diaDe(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

// "2026-12-14T09:32:10" no horário do aparelho
function momentoDe(data) {
  const hora = [data.getHours(), data.getMinutes(), data.getSeconds()].map(n => String(n).padStart(2, '0')).join(':');
  return `${diaDe(data)}T${hora}`;
}

function totalDoDia(dados, dia) {
  return dados.registros
    .filter(registro => registro.quando.startsWith(dia))
    .reduce((soma, registro) => soma + registro.ml, 0);
}

function registrarCopo(dados) {
  dados.registros.push({ quando: momentoDe(new Date()), ml: ML_POR_COPO });
  salvarDados(dados);
}

// R06: remove o copo mais recente de HOJE. Devolve false se não havia o que desfazer.
function desfazerCopo(dados) {
  const hoje = diaDe(new Date());
  for (let i = dados.registros.length - 1; i >= 0; i--) {
    if (dados.registros[i].quando.startsWith(hoje)) {
      dados.registros.splice(i, 1);
      salvarDados(dados);
      return true;
    }
  }
  return false;
}

// R02: meta entre 500 e 5000 ml, de 250 em 250.
function metaValida(valor) {
  return Number.isInteger(valor) && valor >= 500 && valor <= 5000 && valor % 250 === 0;
}

function salvarMeta(dados, valor) {
  if (!metaValida(valor)) return false;
  dados.metaMl = valor;
  salvarDados(dados);
  return true;
}

// R07: apaga registros com mais de 30 dias
function limparAntigos(dados) {
  const limite = new Date();
  limite.setDate(limite.getDate() - 30);
  const diaLimite = diaDe(limite);
  const antes = dados.registros.length;
  dados.registros = dados.registros.filter(registro => registro.quando.slice(0, 10) >= diaLimite);
  if (dados.registros.length !== antes) salvarDados(dados);
}

// Os últimos 7 dias, do mais antigo até hoje: [{ dia, semana, total }]
function ultimosSeteDias(dados) {
  const nomes = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const dias = [];
  for (let i = 6; i >= 0; i--) {
    const data = new Date();
    data.setDate(data.getDate() - i);
    const dia = diaDe(data);
    dias.push({ dia, semana: i === 0 ? 'hoje' : nomes[data.getDay()], total: totalDoDia(dados, dia) });
  }
  return dias;
}

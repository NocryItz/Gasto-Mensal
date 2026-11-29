let gastos = JSON.parse(localStorage.getItem('orcamento_casal_v2')) || [];
let metas = JSON.parse(localStorage.getItem('orcamento_metas')) || {};

const filtroMes = document.getElementById('filtroMes');
const dataGastoInput = document.getElementById('dataGasto');
const metaInput = document.getElementById('metaMensal');

// Define o mês atual como padrão ao abrir
const hoje = new Date();
const mesAtual = hoje.toISOString().slice(0, 7); // YYYY-MM
filtroMes.value = mesAtual;
dataGastoInput.value = hoje.toISOString().slice(0, 10);

function formatarMoeda(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function salvarEAtualizar() {
  localStorage.setItem('orcamento_casal_v2', JSON.stringify(gastos));
  renderizar();
}

function salvarMeta() {
  const mesSelecionado = filtroMes.value;
  const valorMeta = parseFloat(metaInput.value);
  if (!isNaN(valorMeta) && valorMeta > 0) {
    metas[mesSelecionado] = valorMeta;
  } else {
    delete metas[mesSelecionado];
  }
  localStorage.setItem('orcamento_metas', JSON.stringify(metas));
  renderizar();
}

function renderizar() {
  const mesSelecionado = filtroMes.value;
  metaInput.value = metas[mesSelecionado] || '';

  const lista = document.getElementById('listaGastos');
  const listaCategorias = document.getElementById('listaCategorias');
  lista.innerHTML = '';
  listaCategorias.innerHTML = '';

  // Filtra gastos apenas do mês selecionado
  const gastosDoMes = gastos
    .map((item, originalIndex) => ({ ...item, originalIndex }))
    .filter(item => item.data.startsWith(mesSelecionado))
    .sort((a, b) => b.data.localeCompare(a.data));

  let totalP1 = 0;
  let totalP2 = 0;
  const totaisPorCategoria = {};

  gastosDoMes.forEach((item) => {
    if (item.pagador === 'P1') totalP1 += item.valor;
    else totalP2 += item.valor;

    totaisPorCategoria[item.categoria] = (totaisPorCategoria[item.categoria] || 0) + item.valor;

    const dataFormatada = item.data.split('-').reverse().slice(0, 2).join('/');
    const li = document.createElement('li');
    li.className = 'py-3 flex justify-between items-center';
    li.innerHTML = `
      <div>
        <div class="flex items-center gap-2">
          <span class="text-xs bg-slate-100 px-2 py-0.5 rounded-md font-medium">${dataFormatada}</span>
          <p class="font-medium text-slate-800">${item.descricao}</p>
        </div>
        <div class="text-xs text-slate-500 mt-0.5">
          <span>${item.categoria}</span> • 
          <span class="${item.pagador === 'P1' ? 'text-blue-600' : 'text-emerald-600'} font-medium">
            ${item.pagador === 'P1' ? 'Pessoa 1' : 'Pessoa 2'}
          </span>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <span class="font-semibold">${formatarMoeda(item.valor)}</span>
        <button onclick="removerGasto(${item.originalIndex})" class="text-slate-400 hover:text-red-500 font-bold">✕</button>
      </div>
    `;
    lista.appendChild(li);
  });

  if (gastosDoMes.length === 0) {
    lista.innerHTML = '<li class="py-6 text-center text-slate-400">Nenhum gasto registrado neste mês.</li>';
  }

  // Renderiza categorias
  Object.entries(totaisPorCategoria)
    .sort((a, b) => b[1] - a[1])
    .forEach(([cat, val]) => {
      const li = document.createElement('li');
      li.className = 'flex justify-between items-center border-b border-slate-100 pb-2';
      li.innerHTML = `<span>${cat}</span><span class="font-semibold">${formatarMoeda(val)}</span>`;
      listaCategorias.appendChild(li);
    });

  if (Object.keys(totaisPorCategoria).length === 0) {
    listaCategorias.innerHTML = '<li class="text-slate-400 text-xs">Sem dados no mês.</li>';
  }

  // Totais e Meta
  const totalGeral = totalP1 + totalP2;
  document.getElementById('totalGeral').textContent = formatarMoeda(totalGeral);
  document.getElementById('totalP1').textContent = formatarMoeda(totalP1);
  document.getElementById('totalP2').textContent = formatarMoeda(totalP2);

  const metaAtual = metas[mesSelecionado];
  const barra = document.getElementById('barraProgresso');
  const percentualTxt = document.getElementById('percentualMeta');
  const restanteTxt = document.getElementById('saldoRestante');

  if (metaAtual && metaAtual > 0) {
    const pct = Math.min((totalGeral / metaAtual) * 100, 100);
    const pctReal = ((totalGeral / metaAtual) * 100).toFixed(1);
    const restante = metaAtual - totalGeral;

    barra.style.width = `${pct}%`;
    barra.className = `h-3 transition-all duration-300 ${
      totalGeral > metaAtual ? 'bg-red-500' : pct > 80 ? 'bg-amber-500' : 'bg-emerald-500'
    }`;
    percentualTxt.textContent = `${pctReal}% da meta utilizada`;
    restanteTxt.textContent = restante >= 0 
      ? `Restam ${formatarMoeda(restante)}` 
      : `Estourou em ${formatarMoeda(Math.abs(restante))}`;
  } else {
    barra.style.width = '0%';
    percentualTxt.textContent = 'Sem meta definida';
    restanteTxt.textContent = 'Digite um limite acima';
  }

  // Acerto 50/50
  const metade = totalGeral / 2;
  const acertoTexto = document.getElementById('acertoTexto');
  if (totalP1 === totalP2) {
    acertoTexto.textContent = 'Tudo quitado neste mês! 🎉';
  } else if (totalP1 > totalP2) {
    acertoTexto.textContent = `Rafaela deve transferir ${formatarMoeda(totalP1 - metade)} para Wheverson`;
  } else {
    acertoTexto.textContent = `Wheverson deve transferir ${formatarMoeda(totalP2 - metade)} para Rafaela`;
  }
}

document.getElementById('formGasto').addEventListener('submit', (e) => {
  e.preventDefault();
  const descricao = document.getElementById('descricao').value.trim();
  const categoria = document.getElementById('categoria').value;
  const valor = parseFloat(document.getElementById('valor').value);
  const data = document.getElementById('dataGasto').value;
  const pagador = document.getElementById('pagador').value;

  if (!descricao || isNaN(valor) || !data) return;

  gastos.push({ descricao, categoria, valor, data, pagador });
  filtroMes.value = data.slice(0, 7); // Muda o filtro para o mês do gasto lançado
  document.getElementById('descricao').value = '';
  document.getElementById('valor').value = '';
  salvarEAtualizar();
});

function removerGasto(index) {
  gastos.splice(index, 1);
  salvarEAtualizar();
}

function limparMes() {
  const mesSelecionado = filtroMes.value;
  if (confirm(`Deseja apagar todos os gastos de ${mesSelecionado}?`)) {
    gastos = gastos.filter(item => !item.data.startsWith(mesSelecionado));
    salvarEAtualizar();
  }
}

function exportarDados() {
  const blob = new Blob([JSON.stringify({ gastos, metas }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gastos-mensais-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
}

function importarDados(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const dados = JSON.parse(e.target.result);
      if (dados.gastos) {
        gastos = dados.gastos;
        metas = dados.metas || {};
        localStorage.setItem('orcamento_metas', JSON.stringify(metas));
        salvarEAtualizar();
      }
    } catch {
      alert('Arquivo inválido.');
    }
  };
  reader.readAsText(file);
}

renderizar();

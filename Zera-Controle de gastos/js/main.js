
// ZERA - CONTROLE DE GASTOS

// 1. ELEMENTOS DO HTML
const $ = id => document.getElementById(id);

const formulario = $("formGasto");
const descricao = $("descricao");
const tipo = $("tipo");
const valor = $("valor");
const vencimento = $("vencimento");
const categoria = $("categoria");

const totalReceitas = $("totalReceitas");
const totalDespesas = $("totalDespesas");
const saldoAtual = $("saldoAtual");
const situacaoGeral = $("situacaoGeral");

const listaGastos = $("listaGastos");
const listaMes = $("listaMes");

const ordenacao = $("ordenacao");
const filtroMes = $("filtroMes");
const filtroTipo = $("filtroTipo");
const mesSelecionado = $("mesSelecionado");

const receitaMes = $("receitaMês");
const despesaMes = $("despesaMes");
const resultadoMes = $("resultadoMes");

// 2. VARIÁVEIS
let movimentacoes = [];
let configuracoes = { dias_alerta: 3 };

const CHAVE_STORAGE = "zera_movimentacoes";

// 3. CARREGAR DADOS
async function carregarDados() {
    const dadosSalvos = localStorage.getItem(CHAVE_STORAGE);

    if (dadosSalvos !== null) {
        movimentacoes = JSON.parse(dadosSalvos);
    } else {
        try {
            const resposta = await fetch("dados.json");
            if (!resposta.ok) throw new Error("Erro no JSON");

            const dados = await resposta.json();

            movimentacoes = dados.movimentacoes || [];
            configuracoes = dados.configuracoes || configuracoes;

        } catch (erro) {
            console.error(erro);
            alert("Não foi possível carregar os dados.");
        }

        salvarDados();
    }

    atualizarSite();
}

// 4. SALVAR DADOS
function salvarDados() {
    localStorage.setItem(
        CHAVE_STORAGE,
        JSON.stringify(movimentacoes)
    );
}

// 5. FORMATAR VALORES E DATAS
function formatarMoeda(numero) {
    return Number(numero).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function formatarData(data) {
    return data.split("-").reverse().join("/");
}

function obterMes(data) {
    return data.substring(0, 7);
}

// 6. VERIFICAR VENCIMENTOS
function verificarStatus(item) {
    if (item.tipo === "receita") return "normal";

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    const data = new Date(item.vencimento + "T00:00:00");
    const dias = Math.ceil((data - hoje) / 86400000);

    if (dias < 0) return "vencido";
    if (dias <= configuracoes.dias_alerta) return "proximo";

    return "normal";
}

function textoStatus(status) {
    return {
        vencido: "Vencido",
        proximo: "Vencendo em breve",
        normal: "Dentro do prazo"
    }[status];
}

// 7. ATUALIZAR RESUMO FINANCEIRO
function atualizarResumo() {
    let receitas = 0;
    let despesas = 0;

    movimentacoes.forEach(item => {
        if (item.tipo === "receita") {
            receitas += Number(item.valor);
        } else {
            despesas += Number(item.valor);
        }
    });

    const saldo = receitas - despesas;

    totalReceitas.textContent = formatarMoeda(receitas);
    totalDespesas.textContent = formatarMoeda(despesas);
    saldoAtual.textContent = formatarMoeda(saldo);

    if (movimentacoes.length === 0)
        situacaoGeral.textContent = "Sem registros";
    else if (saldo > 0)
        situacaoGeral.textContent = "Saldo positivo";
    else if (saldo < 0)
        situacaoGeral.textContent = "Saldo negativo";
    else
        situacaoGeral.textContent = "Saldo equilibrado";
}

// 8. MOSTRAR MOVIMENTAÇÕES
function mostrarMovimentacoes() {
    let lista = [...movimentacoes];

    if (filtroMes.value !== "todos") {
        lista = lista.filter(item =>
            obterMes(item.vencimento) === filtroMes.value
        );
    }

    if (filtroTipo.value !== "todos") {
        lista = lista.filter(item =>
            item.tipo === filtroTipo.value
        );
    }

    lista.sort((a, b) =>
        ordenacao.value === "recentes"
            ? b.vencimento.localeCompare(a.vencimento)
            : a.vencimento.localeCompare(b.vencimento)
    );

    if (lista.length === 0) {
        listaGastos.innerHTML =
            '<tr><td colspan="7">Nenhuma movimentação encontrada.</td></tr>';
        return;
    }

    listaGastos.innerHTML = lista.map(item => {
        const status = verificarStatus(item);

        return `
        <tr>
            <td>${escaparHTML(item.descricao)}</td>
            <td>${escaparHTML(item.categoria)}</td>
            <td>${item.tipo === "receita" ? "Receita" : "Despesa"}</td>
            <td>${formatarData(item.vencimento)}</td>
            <td>${formatarMoeda(item.valor)}</td>
            <td>
                <span class="status status-${status}">
                    ${textoStatus(status)}
                </span>
            </td>
            <td>
                <button type="button" onclick="excluirMovimentacao(${Number(item.id)})">
                    Excluir
                </button>
            </td>
        </tr>`;
    }).join("");
}

// 9. PROTEGER TEXTOS
function escaparHTML(texto) {
    return String(texto).replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caractere]);
}

// 10. ATUALIZAR FILTROS DE MESES
function atualizarMeses() {
    const meses = [...new Set(
        movimentacoes.map(item => obterMes(item.vencimento))
    )];

    const hoje = new Date();
    const atual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`;

    if (!meses.includes(atual)) meses.push(atual);

    meses.sort();

    const anterior = filtroMes.value;
    const selecionado = mesSelecionado.value;

    filtroMes.innerHTML = '<option value="todos">Todos os meses</option>';
    mesSelecionado.innerHTML = "";

    meses.forEach(mes => {
        const [ano, numero] = mes.split("-");

        const nome = new Date(Number(ano), Number(numero) - 1)
            .toLocaleDateString("pt-BR", {
                month: "long",
                year: "numeric"
            });

        filtroMes.innerHTML += `<option value="${mes}">${nome}</option>`;
        mesSelecionado.innerHTML += `<option value="${mes}">${nome}</option>`;
    });

    if ([...filtroMes.options].some(op => op.value === anterior))
        filtroMes.value = anterior;

    if ([...mesSelecionado.options].some(op => op.value === selecionado))
        mesSelecionado.value = selecionado;
}

// 11. RELATÓRIO MENSAL
function atualizarTabelaMensal() {
    const mes = mesSelecionado.value;

    const lista = movimentacoes.filter(item =>
        obterMes(item.vencimento) === mes
    );

    let receitas = 0;
    let despesas = 0;

    lista.forEach(item => {
        if (item.tipo === "receita")
            receitas += Number(item.valor);
        else
            despesas += Number(item.valor);
    });

    receitaMes.textContent = formatarMoeda(receitas);
    despesaMes.textContent = formatarMoeda(despesas);
    resultadoMes.textContent = formatarMoeda(receitas - despesas);

    if (lista.length === 0) {
        listaMes.innerHTML =
            '<tr><td colspan="6">Nenhum registro neste mês.</td></tr>';
        return;
    }

    listaMes.innerHTML = lista.map(item => {
        const status = verificarStatus(item);

        return `
        <tr>
            <td>${escaparHTML(item.descricao)}</td>
            <td>${item.tipo === "receita" ? "Receita" : "Despesa"}</td>
            <td>${escaparHTML(item.categoria)}</td>
            <td>${formatarData(item.vencimento)}</td>
            <td>${formatarMoeda(item.valor)}</td>
            <td>
                <span class="status status-${status}">
                    ${textoStatus(status)}
                </span>
            </td>
        </tr>`;
    }).join("");
}

// 12. CADASTRAR MOVIMENTAÇÃO
formulario.addEventListener("submit", event => {
    event.preventDefault();

    const nova = {
        id: Date.now(),
        descricao: descricao.value.trim(),
        tipo: tipo.value,
        categoria: categoria.value,
        valor: Number(valor.value),
        vencimento: vencimento.value,
        status: "normal"
    };

    if (!nova.descricao || !nova.vencimento ||
        !Number.isFinite(nova.valor) || nova.valor <= 0) {
        alert("Preencha todos os campos corretamente.");
        return;
    }

    movimentacoes.push(nova);

    salvarDados();
    atualizarSite();
    formulario.reset();

    alert("Movimentação adicionada com sucesso!");
});

// 13. EXCLUIR MOVIMENTAÇÃO
function excluirMovimentacao(id) {
    if (!confirm("Deseja realmente excluir esta movimentação?"))
        return;

    movimentacoes = movimentacoes.filter(item =>
        Number(item.id) !== Number(id)
    );

    salvarDados();
    atualizarSite();
}

// 14. ATUALIZAR SITE
function atualizarSite() {
    atualizarResumo();
    atualizarMeses();
    mostrarMovimentacoes();
    atualizarTabelaMensal();
}

// 15. EVENTOS DOS FILTROS
ordenacao.addEventListener("change", mostrarMovimentacoes);
filtroMes.addEventListener("change", mostrarMovimentacoes);
filtroTipo.addEventListener("change", mostrarMovimentacoes);
mesSelecionado.addEventListener("change", atualizarTabelaMensal);

// 16. INICIAR SISTEMA
carregarDados();

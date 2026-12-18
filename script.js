const CHAVE_USUARIOS = 'bibliotech_usuarios';
const CHAVE_LIVROS = 'bibliotech_livros';

function carregarDados(chave, padrao) {
  const salvo = localStorage.getItem(chave);
  return salvo ? JSON.parse(salvo) : padrao;
}

function salvarDados(chave, dados) {
  localStorage.setItem(chave, JSON.stringify(dados));
}

let usuarios = carregarDados(CHAVE_USUARIOS, [
  { usuario: 'leitor', senha: '1234', email: 'leitor@bibliotech.com', perfil: 'usuario' },
  { usuario: 'admin', senha: 'admin123', email: 'admin@bibliotech.com', perfil: 'admin' }
]);

let livros = carregarDados(CHAVE_LIVROS, [
  { id: 1, titulo: 'Dom Casmurro', autor: 'Machado de Assis', ano: '1899', disponivel: true },
  { id: 2, titulo: 'O Pequeno Príncipe', autor: 'Antoine de Saint-Exupéry', ano: '1943', disponivel: true }
]);

let perfilSelecionado = null;
const telas = document.querySelectorAll('.tela');
const mensagem = document.getElementById('mensagem');

function mostrarTela(id) {
  telas.forEach(tela => { tela.hidden = tela.id !== id; });
  mensagem.textContent = '';
}

function mostrarSecaoAdmin(id) {
  document.querySelectorAll('.secao-interna').forEach(sec => {
    sec.hidden = sec.id !== id;
  });
}

function atualizarResumo() {
  document.getElementById('totalLivros').textContent = livros.length;
  document.getElementById('totalDisponiveis').textContent = livros.filter(l => l.disponivel).length;
  document.getElementById('totalUsuarios').textContent = usuarios.length;
}

function renderizarLivrosAdmin() {
  const container = document.getElementById('conteudoLivrosAdmin');
  if (livros.length === 0) {
    container.innerHTML = '<p class="nota">Nenhum livro cadastrado ainda.</p>';
    return;
  }
  container.innerHTML = livros.map(livro => `
    <div class="item-card">
      <div>
        <strong>${livro.titulo}</strong>
        <p>${livro.autor} · ${livro.ano}</p>
        <span class="status ${livro.disponivel ? 'ok' : 'indisponivel'}">
          ${livro.disponivel ? 'Disponível' : 'Indisponível'}
        </span>
      </div>
      <button type="button" class="btn-secundario" onclick="alternarDisponibilidade(${livro.id})">
        ${livro.disponivel ? 'Marcar indisponível' : 'Marcar disponível'}
      </button>
    </div>
  `).join('');
}

function renderizarLivrosUsuario() {
  const container = document.getElementById('conteudoLivrosUsuario');
  const disponiveis = livros.filter(l => l.disponivel);
  if (disponiveis.length === 0) {
    container.innerHTML = '<p class="nota">Nenhum livro disponível no momento.</p>';
    return;
  }
  container.innerHTML = disponiveis.map(livro => `
    <div class="item-card">
      <div>
        <strong>${livro.titulo}</strong>
        <p>${livro.autor} · ${livro.ano}</p>
        <span class="status ok">Disponível</span>
      </div>
    </div>
  `).join('');
}

function renderizarUsuarios() {
  const container = document.getElementById('conteudoUsuarios');
  container.innerHTML = usuarios.map(u => `
    <div class="item-card">
      <div>
        <strong>${u.usuario} (${u.perfil === 'admin' ? 'Administrador' : 'Usuário'})</strong>
        <p>E-mail: ${u.email}</p>
      </div>
    </div>
  `).join('');
}

window.alternarDisponibilidade = function(id) {
  livros = livros.map(l => l.id === id ? { ...l, disponivel: !l.disponivel } : l);
  salvarDados(CHAVE_LIVROS, livros);
  atualizarResumo();
  renderizarLivrosAdmin();
};

document.querySelectorAll('[data-perfil]').forEach(botao => {
  botao.addEventListener('click', () => {
    perfilSelecionado = botao.dataset.perfil;
    const isAdmin = perfilSelecionado === 'admin';
    document.getElementById('tituloLogin').textContent = isAdmin ? 'Login do Administrador' : 'Login do Usuário';
    document.getElementById('dicaLogin').textContent = isAdmin
      ? 'Teste: usuário admin | senha admin123'
      : 'Teste: usuário leitor | senha 1234';
    document.getElementById('formLogin').reset();
    document.getElementById('erro').textContent = '';
    mostrarTela('login');
    document.getElementById('identificacao').focus();
  });
});

document.getElementById('voltar').addEventListener('click', () => mostrarTela('escolha'));

document.getElementById('irCadastro').addEventListener('click', () => {
  const isAdmin = perfilSelecionado === 'admin';
  document.getElementById('tituloCadastro').textContent = isAdmin ? 'Cadastrar Administrador' : 'Cadastrar Usuário';
  document.getElementById('formCadastro').reset();
  document.getElementById('erroCadastro').textContent = '';
  mostrarTela('cadastro');
});

document.getElementById('voltarLogin').addEventListener('click', () => mostrarTela('login'));

document.getElementById('formCadastro').addEventListener('submit', evento => {
  evento.preventDefault();
  const usuario = document.getElementById('cadUsuario').value.trim();
  const email = document.getElementById('cadEmail').value.trim();
  const senha = document.getElementById('cadSenha').value;

  const existe = usuarios.some(u => u.usuario.toLowerCase() === usuario.toLowerCase() && u.perfil === perfilSelecionado);
  if (existe) {
    document.getElementById('erroCadastro').textContent = 'Este nome de usuário já está cadastrado neste perfil.';
    return;
  }

  usuarios.push({ usuario, senha, email, perfil: perfilSelecionado });
  salvarDados(CHAVE_USUARIOS, usuarios);
  atualizarResumo();
  document.getElementById('formCadastro').reset();
  mostrarTela('login');
  mensagem.textContent = `Conta "${usuario}" criada com sucesso! Faça login para entrar.`;
});

document.getElementById('formLogin').addEventListener('submit', evento => {
  evento.preventDefault();
  if (!perfilSelecionado) { mostrarTela('escolha'); return; }

  const usuario = document.getElementById('identificacao').value.trim();
  const senha = document.getElementById('senha').value;

  const conta = usuarios.find(u => u.usuario === usuario && u.senha === senha && u.perfil === perfilSelecionado);
  if (!conta) {
    document.getElementById('erro').textContent = 'Usuário ou senha incorretos.';
    return;
  }

  document.getElementById('erro').textContent = '';
  if (perfilSelecionado === 'admin') {
    atualizarResumo();
    mostrarSecaoAdmin('gerenciarLivros');
    mostrarTela('painelAdmin');
  } else {
    document.getElementById('nomeUsuario').textContent = conta.usuario;
    renderizarLivrosUsuario();
    mostrarTela('painelUsuario');
  }
});

document.querySelectorAll('[data-abrir]').forEach(botao => {
  botao.addEventListener('click', () => {
    const alvo = botao.dataset.abrir;
    mostrarSecaoAdmin(alvo);
    if (alvo === 'listaLivrosAdmin') renderizarLivrosAdmin();
    if (alvo === 'listaUsuarios') renderizarUsuarios();
    mensagem.textContent = '';
  });
});

document.getElementById('formLivro').addEventListener('submit', evento => {
  evento.preventDefault();
  const titulo = document.getElementById('livroTitulo').value.trim();
  const autor = document.getElementById('livroAutor').value.trim();
  const ano = document.getElementById('livroAno').value.trim();

  livros.push({ id: Date.now(), titulo, autor, ano, disponivel: true });
  salvarDados(CHAVE_LIVROS, livros);
  atualizarResumo();
  document.getElementById('formLivro').reset();
  mensagem.textContent = `Livro "${titulo}" cadastrado com sucesso!`;
});

document.getElementById('atualizarCatalogo').addEventListener('click', () => {
  renderizarLivrosUsuario();
  mensagem.textContent = 'Lista de livros atualizada!';
});

document.querySelectorAll('.sair').forEach(botao => {
  botao.addEventListener('click', () => {
    perfilSelecionado = null;
    document.getElementById('formLogin').reset();
    mostrarTela('escolha');
  });
});

mostrarTela('escolha');
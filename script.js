// PROTÓTIPO: acesso demonstrativo, sem segurança para uso público.
const $ = id => document.getElementById(id);
const credentials = {admin:{name:'admin', pass:'admin123'},reader:{name:'leitor',pass:'1234'}};
let role = null, books = [], users = [];
function show(id) { document.querySelectorAll('.screen').forEach(x=>x.classList.toggle('active',x.id===id)); $('notice').textContent=''; if(id==='admin')refreshCounts(); if(id==='booksAdmin'||id==='reader')renderBooks(); if(id==='users')renderUsers(); }
function note(text){$('notice').textContent=text;}
document.querySelectorAll('[data-role]').forEach(x=>x.addEventListener('click',()=>{role=x.dataset.role; $('loginTitle').textContent=role==='admin'?'Login do Administrador':'Login do Usuário';$('loginForm').reset();$('loginError').textContent='';show('login');}));
$('loginBack').onclick=()=>show('choice');
$('loginForm').addEventListener('submit',e=>{e.preventDefault();const a=credentials[role];if(!a||$('username').value.trim()!==a.name||$('password').value!==a.pass){$('loginError').textContent='Usuário ou senha incorretos.';return;} $('readerName').textContent=a.name;show(role==='admin'?'admin':'reader');});
document.querySelectorAll('[data-logout]').forEach(b=>b.onclick=()=>{role=null;$('loginForm').reset();show('choice');});
document.querySelectorAll('[data-screen]').forEach(b=>b.onclick=()=>{const dst=b.dataset.screen;if(dst==='booksAdmin'||dst==='users'||dst==='admin'){if(role!=='admin')return;}show(dst);});
$('loanSoon').onclick=()=>note('Controle de empréstimos ainda não implementado.');

// Livros e arquivos PDF são guardados no IndexedDB deste navegador, não em servidor.
let dbPromise;
function database(){if(!dbPromise) dbPromise=new Promise((resolve,reject)=>{
  if(!('indexedDB' in window)){reject(new Error('Navegador sem IndexedDB.'));return;}
  const req=indexedDB.open('bibliotech_livros_pdf_v1',1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('livros'))req.result.createObjectStore('livros',{keyPath:'id'});};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
});return dbPromise;}
async function allBooks(){const db=await database();return new Promise((resolve,reject)=>{const r=db.transaction('livros','readonly').objectStore('livros').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function saveBook(book){const db=await database();return new Promise((res,rej)=>{const tx=db.transaction('livros','readwrite');tx.objectStore('livros').put(book);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);});}
async function deleteBook(id){const db=await database();return new Promise((res,rej)=>{const tx=db.transaction('livros','readwrite');tx.objectStore('livros').delete(id);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);});}
async function reloadBooks(){try{books=await allBooks();refreshCounts();renderBooks();}catch(e){$('bookError').textContent='Não foi possível abrir o armazenamento de PDFs. Experimente abrir o site pelo Live Server no VS Code.'; note('Armazenamento local indisponível.');}}
function refreshCounts(){$('booksCount').textContent=books.length;$('usersCount').textContent=users.length;}
function clearBookForm(){$('bookForm').reset();$('bookId').value='';$('bookSave').textContent='Cadastrar livro';$('bookCancel').hidden=true;$('bookError').textContent='';}
$('bookCancel').onclick=clearBookForm;
$('bookForm').addEventListener('submit',async e=>{
  e.preventDefault();if(role!=='admin')return;
  const title=$('bookTitle').value.trim(),author=$('bookAuthor').value.trim(),category=$('bookCategory').value.trim();
  if(!title||!author){$('bookError').textContent='Informe título e autor.';return;}
  const file=$('bookPdf').files[0];
  if(file){
    if(file.size>15*1024*1024||file.size===0){$('bookError').textContent='O PDF deve ter entre 1 byte e 15 MB.';return;}
    const first=await file.slice(0,5).text();
    if(!file.name.toLowerCase().endsWith('.pdf')||first!=='%PDF-'){$('bookError').textContent='Selecione um arquivo PDF válido.';return;}
  }
  const id=$('bookId').value, old=books.find(b=>b.id===id);
  if(id&&!old){$('bookError').textContent='Livro não encontrado.';return;}
  const book={id:id||((crypto.randomUUID&&crypto.randomUUID())||Date.now()+'-'+Math.random()),title,author,category,pdf:file||old?.pdf||null,pdfName:file?.name||old?.pdfName||''};
  $('bookSave').disabled=true;
  try{await saveBook(book);clearBookForm();await reloadBooks();note('Livro salvo com sucesso.');}
  catch{ $('bookError').textContent='Não foi possível salvar o livro ou arquivo. Verifique o espaço de armazenamento.'; }
  finally{$('bookSave').disabled=false;}
});
$('bookSearch').oninput=renderBooks;$('readerSearch').oninput=renderBooks;
function el(tag,text,cls){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;}
function btn(text,action,cls){const b=el('button',text,cls);b.type='button';b.onclick=action;return b;}
function openPdf(book){if(!book.pdf){note('Este livro não possui PDF.');return;} const blob=new Blob([book.pdf],{type:'application/pdf'});const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.target='_blank';a.rel='noopener';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),120000);}
function renderBooks(){for(const [target,filter,admin] of [['adminBooks','bookSearch',true],['readerBooks','readerSearch',false]]){
 const root=$(target),query=$(filter).value.trim().toLowerCase();root.replaceChildren();const list=books.filter(b=>[b.title,b.author,b.category].some(s=>(s||'').toLowerCase().includes(query))).sort((a,b)=>a.title.localeCompare(b.title,'pt-BR'));
 if(!list.length){root.append(el('p',query?'Nenhum livro encontrado.':'Nenhum livro cadastrado.'));continue;}
 for(const b of list){const row=el('article',undefined,'entry'),info=el('div'),h=el('h3',b.title),meta=el('p',`Autor: ${b.author} · Categoria: ${b.category||'Não informada'}`),pdf=el('p',b.pdf?'📄 PDF anexado':'Sem PDF');info.append(h,meta,pdf);const acts=el('div',undefined,'actions');
 if(b.pdf)acts.append(btn('📖 Abrir PDF',()=>openPdf(b)));
 if(admin){acts.append(btn('Editar',()=>{$('bookId').value=b.id;$('bookTitle').value=b.title;$('bookAuthor').value=b.author;$('bookCategory').value=b.category;$('bookPdf').value='';$('bookSave').textContent='Salvar alterações';$('bookCancel').hidden=false;$('bookError').textContent='';$('bookTitle').focus();}));acts.append(btn('Excluir',async()=>{if(!confirm(`Excluir o livro "${b.title}" e seu PDF?`))return;try{await deleteBook(b.id);await reloadBooks();note('Livro excluído.');}catch{note('Falha ao excluir livro.');}},'danger'));}row.append(info,acts);root.append(row);}
 }}
// Compatível com o cadastro de usuários da versão anterior.
const usersKey='bibliotech_usuarios_v1';
function loadUsers(){try{const d=JSON.parse(localStorage.getItem(usersKey)||'[]');return Array.isArray(d)?d.filter(x=>x&&typeof x.id==='string'&&typeof x.nome==='string'&&typeof x.email==='string'&&typeof x.matricula==='string'):[];}catch{return [];}}
users=loadUsers();refreshCounts();
function persistUsers(){localStorage.setItem(usersKey,JSON.stringify(users));refreshCounts();}
function clearUserForm(){$('userForm').reset();$('userId').value='';$('userSave').textContent='Cadastrar usuário';$('userCancel').hidden=true;$('userError').textContent='';}
$('userCancel').onclick=clearUserForm;
$('userSearch').oninput=renderUsers;
$('userForm').addEventListener('submit',e=>{e.preventDefault();if(role!=='admin')return;const id=$('userId').value,nome=$('userName').value.trim(),email=$('userEmail').value.trim().toLowerCase(),matricula=$('userMatricula').value.trim();if(!nome||!email||!matricula)return;
 if(users.some(u=>u.id!==id&&(u.email.toLowerCase()===email||u.matricula.toLowerCase()===matricula.toLowerCase()))){$('userError').textContent='E-mail ou matrícula já cadastrado.';return;}
 const previous=users.map(u=>({...u}));if(id){const u=users.find(u=>u.id===id);if(!u)return;Object.assign(u,{nome,email,matricula});}else users.push({id:Date.now()+'-'+Math.random(),nome,email,matricula});try{persistUsers();clearUserForm();renderUsers();note('Usuário salvo.');}catch{users=previous;$('userError').textContent='Falha ao salvar usuário.';}});
function renderUsers(){const root=$('usersList'),q=$('userSearch').value.trim().toLowerCase();root.replaceChildren();const list=users.filter(u=>[u.nome,u.email,u.matricula].some(s=>s.toLowerCase().includes(q)));if(!list.length){root.append(el('p','Nenhum usuário encontrado.'));return;}
 for(const u of list){const row=el('article',undefined,'entry'),info=el('div'),acts=el('div',undefined,'actions');info.append(el('h3',u.nome),el('p',u.email),el('p','Matrícula: '+u.matricula));acts.append(btn('Editar',()=>{$('userId').value=u.id;$('userName').value=u.nome;$('userEmail').value=u.email;$('userMatricula').value=u.matricula;$('userSave').textContent='Salvar alterações';$('userCancel').hidden=false;$('userName').focus();}),btn('Excluir',()=>{if(!confirm('Excluir '+u.nome+'?'))return;const prev=users;users=users.filter(x=>x.id!==u.id);try{persistUsers();renderUsers();}catch{users=prev;note('Falha ao excluir.');}},'danger'));row.append(info,acts);root.append(row);}}
reloadBooks();

// Botão de exibir/ocultar senha enquanto a pessoa digita.
const togglePassword = $('togglePassword');
function ocultarSenha() {
  $('password').type = 'password';
  togglePassword.textContent = '👁️';
  togglePassword.setAttribute('aria-label', 'Mostrar senha');
  togglePassword.setAttribute('title', 'Mostrar senha');
  togglePassword.setAttribute('aria-pressed', 'false');
}
togglePassword.addEventListener('click', () => {
  const mostrar = $('password').type === 'password';
  $('password').type = mostrar ? 'text' : 'password';
  togglePassword.textContent = mostrar ? '🙈' : '👁️';
  togglePassword.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
  togglePassword.setAttribute('title', mostrar ? 'Ocultar senha' : 'Mostrar senha');
  togglePassword.setAttribute('aria-pressed', String(mostrar));
});
document.querySelectorAll('[data-role],[data-logout]').forEach(botao => botao.addEventListener('click', ocultarSenha));

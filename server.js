const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = 5500;
const MANIFEST_PATH = path.join(__dirname, 'manifest.json');
const VIDEOS_DIR = path.join(__dirname, 'videos');


if (!fs.existsSync(VIDEOS_DIR)) {
  fs.mkdirSync(VIDEOS_DIR);
}

const CATEGORIA_POR_DIA = {
  0: 'fimDeSemana', 
  1: 'internas',    
  2: 'internas',    
  3: 'hortifruti',  
  4: 'internas',   
  5: 'fimDeSemana', 
  6: 'fimDeSemana', 
};

const CATEGORIAS_VALIDAS = ['internas', 'hortifruti', 'fimDeSemana'];
const TVS_VALIDAS = ['tv1', 'tv2', 'tv3', 'tv4', 'tv5'];

function getCategoriaAtual() {
  const dia = new Date().getDay();
  return CATEGORIA_POR_DIA[dia];
}

function manifestPadrao() {
  return {
    tv1: { internas: '', hortifruti: '', fimDeSemana: '' },
    tv2: { internas: '', hortifruti: '', fimDeSemana: '' },
    tv3: { internas: '', hortifruti: '', fimDeSemana: ''},
    tv4: { internas: '', hortifruti: '', fimDeSemana: ''},
    tv5: { internas: '', hortifruti: '', fimDeSemana: ''}
  };
}


function garantirManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifestPadrao(), null, 2));
    return;
  }

  const atual = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));
  let precisaSalvar = false;
  const novo = manifestPadrao();

  for (const tv of TVS_VALIDAS) {
    if (typeof atual[tv] === 'string') {
      novo[tv].internas = atual[tv];
      precisaSalvar = true;
    } else if (atual[tv] && typeof atual[tv] === 'object') {
      // só copia as categorias válidas (evita manter chaves digitadas errado, como "hortifrutti")
      for (const cat of CATEGORIAS_VALIDAS) {
        if (atual[tv][cat]) novo[tv][cat] = atual[tv][cat];
      }
      // se existir uma categoria com nome errado, marca para regravar o arquivo já corrigido
      if (Object.keys(atual[tv]).some(cat => !CATEGORIAS_VALIDAS.includes(cat))) {
        precisaSalvar = true;
      }
    } else {
      precisaSalvar = true;
    }
  }

  if (precisaSalvar || TVS_VALIDAS.some(tv => typeof atual[tv] === 'string' || !atual[tv])) {
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(novo, null, 2));
  }
}

function lerManifest() {
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));
}

function salvarManifest(dados) {
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(dados, null, 2));
}

function resolverVideoDoDia(manifestTv, categoriaAtual) {
  if (manifestTv[categoriaAtual]) return manifestTv[categoriaAtual];
  if (manifestTv.internas) return manifestTv.internas;
  for (const cat of CATEGORIAS_VALIDAS) {
    if (manifestTv[cat]) return manifestTv[cat];
  }
  return '';
}

garantirManifest();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, VIDEOS_DIR),
  filename: (req, file, cb) => {
    const tv = TVS_VALIDAS.includes(req.body.tv) ? req.body.tv : 'tv1';
    const categoria = CATEGORIAS_VALIDAS.includes(req.body.categoria) ? req.body.categoria : 'internas';
    cb(null, `${tv}_${categoria}.mp4`);
  }
});
const upload = multer({ storage });

app.use(express.json());
app.use(express.static(__dirname));
app.use('/videos', express.static(VIDEOS_DIR));


app.get('/api/manifest', (req, res) => {
  try {
    const dados = lerManifest();
    const categoriaAtual = getCategoriaAtual();
    const resposta = { categoriaAtual };
    for (const tv of TVS_VALIDAS) {
      resposta[tv] = resolverVideoDoDia(dados[tv] || {}, categoriaAtual);
    }
    res.json(resposta);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao ler manifest.json' });
  }
});


app.get('/api/manifest/full', (req, res) => {
  try {
    res.json({ manifest: lerManifest(), categoriaAtual: getCategoriaAtual() });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao ler manifest.json' });
  }
});


app.post('/api/manifest', (req, res) => {
  try {
    const atual = lerManifest();
    const atualizado = { ...atual, ...req.body };
    salvarManifest(atualizado);
    res.json(atualizado);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao salvar manifest.json' });
  }
});


app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Nenhum arquivo recebido. Escolha um vídeo antes de enviar.' });
    }

    const tv = TVS_VALIDAS.includes(req.body.tv) ? req.body.tv : 'tv1';
    const categoria = CATEGORIAS_VALIDAS.includes(req.body.categoria) ? req.body.categoria : 'internas';

    const urlLocal = `/videos/${tv}_${categoria}.mp4?v=${Date.now()}`;

    const atual = lerManifest();
    if (!atual[tv]) atual[tv] = { internas: '', hortifruti: '', fimDeSemana: '' };
    atual[tv][categoria] = urlLocal;
    salvarManifest(atual);

    res.json({ ok: true, url: urlLocal, categoria, manifest: atual });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao salvar vídeo: ' + e.message });
  }
});


app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin.html'));
});


app.get('/tv1', (req, res) => {
  res.sendFile(path.join(__dirname, 'tv1.html'));
});

app.get('/tv2', (req, res) => {
  res.sendFile(path.join(__dirname, 'tv2.html'));
});

app.get('/tv3', (req, res) => {
  res.sendFile(path.join(__dirname, 'tv3.html'));
});

app.get('/tv4', (req, res) => {
  res.sendFile(path.join(__dirname, 'tv4.html'));
});

app.get('/tv5', (req, res) => {
  res.sendFile(path.join(__dirname, 'tv5.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Painel Tv rodando em http://localhost:${PORT}`);
  console.log(`Admin: http://localhost:${PORT}/admin`);
  console.log(`Categoria de hoje: ${getCategoriaAtual()}`);
});
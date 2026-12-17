(function () {
  'use strict';
  var d = document, root = d.documentElement, MAX = 400, LIMITE_URL = 1900;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var reduz = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var revelarTudo = function () { $$('.reveal').forEach(function (e) { e.classList.add('is-visible'); }); };

  var TIPOS = {
    dashboard: { rot: 'Dashboard ou painel', ass: 'dashboard', p2: 'Origem dos dados' },
    site: { rot: 'Site ou página', ass: 'site', p2: 'O que o site precisa fazer' },
    rede: { rot: 'Monitoramento de rede', ass: 'monitoramento de rede', p2: 'Tamanho da rede' },
    indefinido: { rot: 'Ainda não sei', ass: 'preciso de ajuda para escolher', p2: 'Já tem algo pronto' }
  };

  // Corta por pontos de código e descarta surrogates soltos (evita URIError em encodeURIComponent).
  function limpar(s) {
    return Array.from(s).filter(function (c) {
      var k = c.charCodeAt(0); return c.length > 1 || k < 0xD800 || k > 0xDFFF;
    }).slice(0, MAX).join('');
  }

  function meta(n) { var m = $('meta[name="' + n + '"]'); return m ? (m.getAttribute('content') || '').trim() : ''; }

  // Revelação ao rolar e seção ativa. Qualquer falha deixa tudo visível.
  function iniciarObservers() {
    if (reduz() || !('IntersectionObserver' in window)) { revelarTudo(); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    $$('.reveal').forEach(function (e) { io.observe(e); });

    var atual = null;
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) atual = e.target.id;
        else if (atual === e.target.id) atual = null;
      });
      $$('nav a[data-secao]').forEach(function (a) {
        if (a.getAttribute('data-secao') === atual) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    ['servicos', 'trabalhos', 'como'].forEach(function (id) { var s = d.getElementById(id); if (s) so.observe(s); });
  }

  function iniciarBriefing(email) {
    var form = $('#briefing'), grupo = $('#grupo-tipo'), erroTipo = $('#erro-tipo');
    var desc = $('#descricao'), cont = $('#contador'), erroLim = $('#erro-limite');
    var previa = $('#previa-email'), apoio = $('#apoio-email'), fb = $('#copia-fallback');
    var fbTxt = $('#copia-texto'), aviso = $('#aviso-origem'), av2 = $('#aviso-pergunta2');
    var titulo = $('#titulo-proposta'), marca = meta('wms-marca') || 'WMS Forge';
    if (!form || !grupo || !desc || !previa || !titulo) throw new Error('estrutura');
    var previaInicial = previa.textContent, tPrev = null, tCopia = null;

    function tipoAtual() { var r = $('input[name="tipo"]:checked', form); return r ? r.value : ''; }

    function p2Atual(tipo) {
      var r = $('input[name="p2-' + tipo + '"]:checked', form);
      return r ? r.value : '';
    }

    function montar() {
      var tipo = tipoAtual(); if (!tipo) return null;
      var t = TIPOS[tipo];
      var txt = limpar(desc.value.replace(/\r\n?/g, '\n').trim());
      var corpo = ['Olá, Wagner!', '', 'Quero pedir uma proposta.', '',
        'Tipo: ' + t.rot,
        t.p2 + ': ' + (p2Atual(tipo) || 'não informado'),
        'O que quero resolver: ' + (txt || 'não informado'), '',
        'Meu nome:', 'Cidade ou empresa (opcional):', '',
        'Enviado pela página ' + marca + '.'].join('\n');
      var ass = 'Pedido de proposta: ' + t.ass, url = null;
      try {
        url = 'mailto:' + email + '?subject=' + encodeURIComponent(ass) +
          '&body=' + encodeURIComponent(corpo.replace(/\n/g, '\r\n'));
      } catch (e) { url = null; }
      return { assunto: ass, corpo: corpo, url: url };
    }

    // Mostra a mensagem na caixa de apoio; no aviso de URL longa deixa "Copiar mensagem" como caminho principal. O texto do visitante não é alterado.
    function apoioMsg(msg, destacar) {
      var st = $('#status-mailto'), bm = $('#btn-copiar-msg');
      if (st) st.textContent = msg;
      if (apoio) apoio.hidden = false;
      if (bm) { bm.classList.toggle('btn-primario', destacar); bm.classList.toggle('btn-secundario', !destacar); }
    }

    function atualizarPrevia() {
      var m = montar();
      previa.textContent = m ? 'Assunto: ' + m.assunto + '\n\nMensagem:\n' + m.corpo : previaInicial;
    }
    function agendarPrevia() { clearTimeout(tPrev); tPrev = setTimeout(atualizarPrevia, 150); }

    function mostrarP2(anunciar) {
      var tipo = tipoAtual(), alvo = null;
      $$('[data-pergunta2]', form).forEach(function (f) {
        var on = f.getAttribute('data-pergunta2') === tipo;
        f.hidden = !on; if (on) alvo = f;
      });
      if (anunciar && alvo && av2) {
        var lg = $('legend', alvo);
        av2.textContent = 'Pergunta 2 atualizada. ' + (lg && lg.firstChild ? lg.firstChild.textContent : '');
      }
    }

    function limparErroTipo() { erroTipo.hidden = true; grupo.removeAttribute('aria-invalid'); }

    function atualizarContador() {
      var n = desc.value.length;
      cont.textContent = n + ' de ' + MAX;
      cont.setAttribute('aria-live', n >= 350 ? 'polite' : 'off');
      erroLim.hidden = n < MAX;
    }

    function rolar(el) {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ behavior: reduz() ? 'auto' : 'smooth', block: 'start' });
    }

    function irProposta(tipo) {
      if (tipo && TIPOS[tipo]) {
        var r = $('input[name="tipo"][value="' + tipo + '"]', form);
        if (r) {
          r.checked = true; limparErroTipo(); mostrarP2(true); atualizarPrevia();
          if (aviso) aviso.hidden = false;
        }
      }
      rolar(titulo);
    }

    $$('[data-acao="pedir-proposta"],[data-acao="ir-proposta"]').forEach(function (a) {
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        irProposta(a.getAttribute('data-acao') === 'pedir-proposta' ? a.getAttribute('data-tipo') : '');
      });
    });

    $$('input[name="tipo"]', form).forEach(function (r) {
      r.addEventListener('change', function () {
        limparErroTipo(); mostrarP2(true); if (aviso) aviso.hidden = true; atualizarPrevia();
      });
    });
    form.addEventListener('change', function (e) {
      if (e.target.name !== 'tipo') agendarPrevia();
    });
    desc.addEventListener('input', function () { atualizarContador(); agendarPrevia(); });
    form.addEventListener('submit', function (e) { e.preventDefault(); });

    $('#btn-abrir-email').addEventListener('click', function () {
      var m = montar();
      if (!m) {
        erroTipo.hidden = false; grupo.setAttribute('aria-invalid', 'true');
        var primeiro = $('input[name="tipo"]', form); if (primeiro) primeiro.focus();
        return;
      }
      limparErroTipo();
      atualizarPrevia();
      if (!m.url || m.url.length > LIMITE_URL) {
        apoioMsg('Sua mensagem ficou grande demais para abrir o e-mail sozinho. Toque em "Copiar mensagem" e cole no seu e-mail. Seu texto continua aqui, sem alteração.', true);
        return;
      }
      apoioMsg('Abrimos seu e-mail. Revise e toque em Enviar por lá.', false);
      window.location.href = m.url;
    });

    function statusPara(btn) {
      if (btn.closest('#apoio-email')) return $('#copia-status');
      if (btn.closest('footer')) return $('#copia-status-rodape');
      var p = btn.closest('.acoes-linha') || btn.parentNode, nx = p.nextElementSibling;
      if (!nx || !nx.hasAttribute('data-copia-status')) {
        nx = d.createElement('p'); nx.className = 'copia-status';
        nx.setAttribute('aria-live', 'polite'); nx.setAttribute('data-copia-status', '');
        p.parentNode.insertBefore(nx, p.nextSibling);
      }
      return nx;
    }

    function copiar(btn, texto, ok) {
      var st = statusPara(btn);
      function falha() {
        if (fb && fbTxt) {
          var ancora = btn.closest('#apoio-email') ? null : (btn.closest('.acoes-linha') || btn.parentNode);
          if (ancora) ancora.parentNode.insertBefore(fb, (st && st.parentNode === ancora.parentNode ? st : ancora).nextSibling);
          fb.hidden = false; fbTxt.value = texto; fbTxt.focus(); fbTxt.select();
        }
        st.textContent = 'Não foi possível copiar sozinho. Selecione o texto abaixo e copie.';
      }
      function sucesso() {
        if (fb) fb.hidden = true;
        st.textContent = ok;
        clearTimeout(tCopia);
        tCopia = setTimeout(function () { st.textContent = ''; }, 4000);
      }
      try {
        if (!navigator.clipboard || !navigator.clipboard.writeText) { falha(); return; }
        navigator.clipboard.writeText(texto).then(sucesso, falha);
      } catch (e) { falha(); }
    }

    $$('[data-acao="copiar-email"]').forEach(function (b) {
      b.addEventListener('click', function () { copiar(b, email, 'E-mail copiado.'); });
    });
    var bm = $('#btn-copiar-msg');
    if (bm) bm.addEventListener('click', function () {
      var m = montar();
      if (!m) { copiar(bm, email, 'E-mail copiado.'); return; }
      copiar(bm, 'Para: ' + email + '\nAssunto: ' + m.assunto + '\n\n' + m.corpo, 'Mensagem copiada.');
    });

    mostrarP2(false); atualizarContador(); atualizarPrevia();
  }

  try {
    var email = meta('wms-contato-email');
    if (!/^[^\s@<>,;?&=:]+@[^\s@<>,;?&=:]+\.[^\s@<>,;?&=:]+$/.test(email)) {
      // Sem e-mail confiável: mantém a versão sem JS (links mailto estáticos).
      return;
    }
    iniciarBriefing(email);
    root.classList.add('js');
    iniciarObservers();
  } catch (e) {
    root.classList.remove('js');
    revelarTudo();
  }
})();

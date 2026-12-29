/*!
 * Use Roma — contato (contato.html)
 * O formulário só monta o texto e abre o WhatsApp da loja em nova aba:
 * nada é enviado nem guardado pelo site; não pedimos nome, telefone ou e-mail.
 */
(function (window, document) {
  'use strict';
  var Roma = window.Roma;

  Roma.page('contato', function () {
    var form = Roma.$('[data-contact-form]');
    if (!form) return;
    var subject = Roma.$('#assunto', form);
    var order = Roma.$('#pedido-num', form);
    var msg = Roma.$('#mensagem', form);
    var count = Roma.$('[data-msg-count]', form);
    var status = Roma.$('[data-contact-status]', form);
    var errS = Roma.$('#assunto-erro', form);
    var errM = Roma.$('#mensagem-erro', form);

    var pedido = Roma.params().get('pedido');
    if (pedido) { order.value = pedido.toUpperCase().slice(0, 24); subject.value = 'Pedido'; }

    msg.addEventListener('input', function () {
      count.textContent = msg.value.length + '/600';
      if (msg.value.trim().length >= 5) { msg.removeAttribute('aria-invalid'); errM.textContent = ''; }
    });
    subject.addEventListener('change', function () { if (subject.value) { subject.removeAttribute('aria-invalid'); errS.textContent = ''; } });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.textContent = '';
      status.className = 'newsletter__status';
      var bad = null;
      if (!subject.value) { subject.setAttribute('aria-invalid', 'true'); errS.textContent = 'Escolha um assunto.'; bad = bad || subject; }
      if (msg.value.trim().length < 5) { msg.setAttribute('aria-invalid', 'true'); errM.textContent = 'Escreva sua mensagem (mínimo de 5 caracteres).'; bad = bad || msg; }
      if (bad) { bad.focus(); return; }
      var text = 'Olá! Assunto: ' + subject.value + '.' +
        (order.value.trim() ? ' Pedido: ' + order.value.trim().toUpperCase() + '.' : '') +
        '\n\n' + msg.value.trim();
      var url = Roma.whatsappUrl(text);
      if (!url) { status.className = 'newsletter__status is-error'; status.textContent = 'O WhatsApp da loja ainda não foi configurado.'; return; }
      // (com 'noopener' o window.open sempre devolve null; cortamos o vínculo à mão)
      var win = window.open(url, '_blank');
      if (win) { try { win.opener = null; } catch (er) { /* sem ação */ } }
      status.className = 'newsletter__status is-success';
      status.textContent = win === null
        ? 'Seu navegador bloqueou a nova aba. Use o link: '
        : 'Abrimos o WhatsApp em uma nova aba com a sua mensagem. Revise e envie por lá.';
      if (win === null) {
        status.appendChild(Roma.h('a.link', { href: url, target: '_blank', rel: 'noopener' }, 'abrir o WhatsApp', Roma.h('span.u-sr-only', ' (abre em nova aba)')));
      }
    });
  });
})(window, document);

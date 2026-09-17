(function () {
  'use strict';

  function recoverEscapedRichText(content) {
    let recovered = String(content || '');
    for (let attempt = 0; attempt < 12; attempt++) {
      if (!/^\s*&(?:amp;)*lt;(?:ul|ol|li|div|p|span|font|b|strong|em|i)\b/i.test(recovered)) break;
      recovered = recovered
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#(?:39|x27);/gi, "'")
        .replace(/&amp;/gi, '&');
    }
    return DOMPurify.sanitize(recovered);
  }

  window.DropLockNoteContent = { recoverEscapedRichText };
})();

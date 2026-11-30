export async function onRequest(context) {
  const response = await context.next();
  const contentType = response.headers.get('content-type') || '';

  if (response.status !== 200 || !contentType.includes('text/html')) {
    return response;
  }

  const guestScript = `
<script>
(function(){
  function add(){
    var card = document.querySelector('.auth-card');
    if(!card || document.getElementById('lfGuestBrowseLink')) return;

    var a = document.createElement('a');
    a.id = 'lfGuestBrowseLink';
    a.href = '/browse.html';
    a.textContent = '👀 先随便看看，不登录';
    a.style.cssText = 'display:block;text-align:center;margin:12px 0 2px;padding:11px 12px;border:1px solid #bfdbfe;border-radius:12px;background:#eff6ff;color:#2563eb;font-size:14px;font-weight:700;text-decoration:none;font-family:inherit';

    var sub = card.querySelector('.auth-sub');
    if(sub && sub.parentNode === card){
      sub.insertAdjacentElement('afterend', a);
    } else {
      card.appendChild(a);
    }
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', add);
  } else {
    add();
  }

  setInterval(add, 2000);
})();
</script>`;

  return new HTMLRewriter()
    .on('body', {
      element(element) {
        element.append(
          '<script src="/features-widget.js?v=3" defer></script>' + guestScript,
          { html: true }
        );
      }
    })
    .transform(response);
}

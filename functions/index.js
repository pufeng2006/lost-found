export async function onRequest(context) {
  const response = await context.next();
  const contentType = response.headers.get('content-type') || '';

  if (response.status !== 200 || !contentType.includes('text/html')) {
    return response;
  }

  const headScript = `
<script>
(function(){
  try {
    var token = localStorage.getItem('lf_token');
    var isLogin = false;
    try {
      isLogin = new URLSearchParams(location.search).get('login') === '1';
    } catch (e) {}
    if (!token && !isLogin) {
      location.replace('/browse.html');
    }
  } catch (e) {}
})();
</script>`;

  const bodyScript = `
<script src="/features-widget.js?v=4" defer></script>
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
    .on('head', {
      element(element) {
        element.append(headScript, { html: true });
      }
    })
    .on('body', {
      element(element) {
        element.append(bodyScript, { html: true });
      }
    })
    .transform(response);
}

export async function onRequest(context) {
  const response = await context.next();
  const contentType = response.headers.get('content-type') || '';

  if (response.status !== 200 || !contentType.includes('text/html')) {
    return response;
  }

  return new HTMLRewriter()
    .on('body', {
      element(element) {
        element.append(
          '<script src="/features-widget.js?v=2" defer></script>',
          { html: true }
        );
      }
    })
    .transform(response);
}

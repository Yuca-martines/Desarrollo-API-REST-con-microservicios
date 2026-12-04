const OAuthService = require('../services/oauth.service');

const oauthService = new OAuthService();

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

class OAuthController {
  async iniciarGoogle(req, res, next) {
    try {
      const url = await oauthService.iniciarFlujo('google');
      return res.redirect(url);
    } catch (error) {
      return next(error);
    }
  }

  async callbackGoogle(req, res, next) {
    try {
      const redirectUrl = await oauthService.procesarCallback('google', req.query);
      return res.redirect(redirectUrl);
    } catch (error) {
      return next(error);
    }
  }

  async iniciarFacebook(req, res, next) {
    try {
      const url = await oauthService.iniciarFlujo('facebook');
      return res.redirect(url);
    } catch (error) {
      return next(error);
    }
  }

  async callbackFacebook(req, res, next) {
    try {
      const redirectUrl = await oauthService.procesarCallback('facebook', req.query);
      return res.redirect(redirectUrl);
    } catch (error) {
      return next(error);
    }
  }

  async intercambiarToken(req, res, next) {
    try {
      const resultado = await oauthService.intercambiarCodigoPorToken(req.body || {});
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  }

  resultado(req, res, next) {
    try {
      const codigo = req.query?.codigo ? String(req.query.codigo) : '';
      const accept = req.headers.accept || '';

      if (accept.includes('application/json') && !accept.includes('text/html')) {
        return res.status(200).json({
          mensaje: codigo
            ? 'Código OAuth recibido. Intercámbialo por un JWT en POST /api/auth/oauth/token.'
            : 'No se recibió código OAuth en la consulta.',
          codigo: codigo || null,
        });
      }

      const safeCodigo = escapeHtml(codigo);
      const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Resultado OAuth 2.0 - srv-autenticacion</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 680px; margin: 40px auto; padding: 0 16px; color: #1e293b; }
    .card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 20px; background: #f8fafc; }
    code, pre { background: #0f172a; color: #e2e8f0; padding: 10px 12px; border-radius: 6px; display: block; overflow-x: auto; }
    button { margin-top: 12px; padding: 10px 16px; border: 0; border-radius: 6px; background: #2563eb; color: #fff; cursor: pointer; font-weight: 600; }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Resultado de autenticación OAuth</h1>
    ${
      safeCodigo
        ? `<p>Código de un solo uso recibido (válido por máximo 5 minutos):</p>
           <code id="codigo">${safeCodigo}</code>
           <button id="btnCanjear">Canjear código por JWT (POST /api/auth/oauth/token)</button>
           <pre id="respuesta" style="display:none;margin-top:14px;"></pre>
           <script>
             const btn = document.getElementById('btnCanjear');
             const out = document.getElementById('respuesta');
             btn.addEventListener('click', async () => {
               btn.disabled = true;
               try {
                 const res = await fetch('/api/auth/oauth/token', {
                   method: 'POST',
                   headers: { 'Content-Type': 'application/json' },
                   body: JSON.stringify({ codigo: ${JSON.stringify(codigo)} })
                 });
                 const data = await res.json();
                 out.style.display = 'block';
                 out.textContent = JSON.stringify(data, null, 2);
               } catch (e) {
                 out.style.display = 'block';
                 out.textContent = 'Error de red: ' + e.message;
               }
             });
           </script>`
        : '<p>No se recibió el parámetro <strong>codigo</strong> en la URL.</p>'
    }
  </div>
</body>
</html>`;
      return res.status(200).type('html').send(html);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new OAuthController();

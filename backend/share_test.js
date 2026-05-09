import http from 'http';
import https from 'https';

const BASE = 'http://localhost:5000';

async function request(method, path, body, token, extraHeaders = {}) {
  const data = body ? JSON.stringify(body) : null;
  const url = new URL(path, BASE);
  const opts = {
    method,
    headers: {
      'Accept': '*/*',
      ...extraHeaders,
    },
  };
  if (data) {
    opts.headers['Content-Type'] = 'application/json';
    opts.headers['Content-Length'] = Buffer.byteLength(data);
  }
  if (token) opts.headers['Authorization'] = `Bearer ${token}`;

  return new Promise((resolve, reject) => {
    const req = (url.protocol === 'https:' ? https : http).request(url, opts, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        const text = buf.toString('utf8');
        let parsed = text;
        try { parsed = JSON.parse(text); } catch (_) {}
        resolve({ status: res.statusCode, headers: res.headers, body: parsed, raw: buf });
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

(async function () {
  try {
    // login
    const login = await request('POST', '/api/auth/login', { email: 'test@example.com', password: 'password123' });
    if (!login.body || !login.body.token) {
      console.error('Login failed', login);
      process.exit(1);
    }
    const token = login.body.token;
    console.log('Logged in, token length:', token.length);

    // 1) Public share link (no password)
    const publicShare = await request('POST', '/api/shares', { fileId: 7, isPublic: true }, token);
    console.log('Create public share status:', publicShare.status, 'body:', publicShare.body);
    const pubToken = publicShare.body && publicShare.body.token;
    if (!pubToken) {
      console.error('Public share creation failed');
    } else {
      // fetch public info
      const info = await request('GET', `/api/public/shares/${encodeURIComponent(pubToken)}`);
      console.log('Public info status:', info.status, 'body:', info.body);
      // fetch preview
      const preview = await request('GET', `/api/public/shares/${encodeURIComponent(pubToken)}/preview`);
      console.log('Public preview status:', preview.status, 'content-type:', preview.headers['content-type']);
      console.log('Public preview body (first 200):', preview.raw.toString('utf8').slice(0,200));
    }

    // 2) Password-protected share link
    const pwdShare = await request('POST', '/api/shares', { fileId: 7, isPublic: true, password: 'sharepass' }, token);
    console.log('Create passworded share status:', pwdShare.status, 'body:', pwdShare.body);
    const pwdToken = pwdShare.body && pwdShare.body.token;
    if (!pwdToken) {
      console.error('Passworded share creation failed');
    } else {
      const info2 = await request('GET', `/api/public/shares/${encodeURIComponent(pwdToken)}`);
      console.log('Passworded info status:', info2.status, 'body:', info2.body);
      // preview without password (should require password)
      const previewNo = await request('GET', `/api/public/shares/${encodeURIComponent(pwdToken)}/preview`);
      console.log('Preview without password status:', previewNo.status, 'body:', previewNo.body);
      // preview with header x-share-password
      const previewYes = await request('GET', `/api/public/shares/${encodeURIComponent(pwdToken)}/preview`, null, null, { 'x-share-password': 'sharepass' });
      console.log('Preview with password status:', previewYes.status, 'content-type:', previewYes.headers['content-type']);
      console.log('Preview with password body (first 200):', previewYes.raw.toString('utf8').slice(0,200));
    }

    console.log('Share link tests completed.');
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();

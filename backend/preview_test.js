import fs from 'fs';
import https from 'https';
import http from 'http';

const base = 'http://localhost:5000';

async function postJson(path, body, token) {
  const data = JSON.stringify(body);
  const url = new URL(path, base);
  const opts = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(data),
    },
  };
  if (token) opts.headers['Authorization'] = `Bearer ${token}`;

  return new Promise((resolve, reject) => {
    const req = (url.protocol === 'https:' ? https : http).request(url, opts, (res) => {
      let out = '';
      res.setEncoding('utf8');
      res.on('data', (c) => (out += c));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(out || '{}') });
        } catch (e) {
          resolve({ status: res.statusCode, body: out });
        }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

(async function () {
  try {
    const login = await postJson('/api/auth/login', { email: 'test@example.com', password: 'password123' });
    if (!login.body || !login.body.token) {
      console.error('Login failed', login);
      process.exit(1);
    }
    const token = login.body.token;
    console.log('Token obtained');

    const preview = await postJson('/api/files/7/preview-link', { expiresInMinutes: 5, password: 'secret123' }, token);
    console.log('Preview response:', JSON.stringify(preview, null, 2));
      if (preview && preview.body && preview.body.signedUrl) {
        const signed = preview.body.signedUrl;
        console.log('Fetching signed URL...');
        const url = new URL(signed);
        const result = await new Promise((resolve, reject) => {
          const req = (url.protocol === 'https:' ? https : http).get(url, { headers: { 'Accept': '*' } }, (res) => {
            let out = '';
            res.setEncoding('utf8');
            res.on('data', (c) => (out += c));
            res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: out }));
          });
          req.on('error', reject);
        });
        console.log('Signed fetch status:', result.status);
        console.log('Signed fetch headers:', JSON.stringify(result.headers));
        console.log('Signed fetch body (first 200 chars):', result.body.slice(0, 200));
      }
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();

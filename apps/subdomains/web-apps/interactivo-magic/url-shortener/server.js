const express = require('express');
const cors = require('cors');
const db = require('./db');
const { generateShortCode } = require('./utils/codeGenerator');

const app = express();
const PORT = process.env.PORT || 3099;
const PUBLIC_BASE = (process.env.PUBLIC_BASE || 'https://magic.atpdev.dev').replace(/\/$/, '');

// Middlewares (25mb limit so 16-25 HD WebP photos in ?z= payload always succeed)
app.use(cors());
app.use(express.json({ limit: '25mb' }));

/**
 * Health check
 */
app.get('/api/v1/health', (req, res) => {
    res.json({ ok: true, service: 'magic-shortener' });
});

/**
 * Resolve short code as JSON (no HTTP header size limit!)
 * GET /api/v1/get/:code
 */
app.get('/api/v1/get/:code', (req, res) => {
    const code = String(req.params.code || '').trim();
    if (!code || !/^[a-zA-Z0-9_-]{3,32}$/.test(code)) {
        return res.status(400).json({ error: 'Invalid short code' });
    }

    db.get('SELECT long_url FROM urls WHERE short_code = ?', [code], (err, row) => {
        if (err) {
            console.error('[shortener] DB read error:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        if (!row) {
            return res.status(404).json({ error: 'Not found' });
        }
        db.run('UPDATE urls SET clicks = clicks + 1 WHERE short_code = ?', [code]);
        return res.json({
            success: true,
            id: code,
            url: row.long_url
        });
    });
});

/**
 * Shorten handler for POST /api/v1/shorten and POST /api/shorten
 */
function handleShorten(req, res) {
    const url = req.body && typeof req.body.url === 'string' ? req.body.url.trim() : '';

    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }
    if (url.length > 20 * 1024 * 1024) {
        return res.status(413).json({ error: 'Payload too large' });
    }

    // Deduplicate identical payloads (only for reasonable lengths to keep lookup fast)
    const lookupOrInsert = () => {
        const shortCode = generateShortCode();
        db.run('INSERT INTO urls (short_code, long_url) VALUES (?, ?)', [shortCode, url], function (err) {
            if (err) {
                console.error('[shortener] DB insert error:', err);
                return res.status(500).json({ error: 'Failed to create short URL' });
            }
            const shortUrl = `${PUBLIC_BASE}/?v=${shortCode}`;
            return res.json({
                success: true,
                id: shortCode,
                shortCode,
                short_url: shortUrl,
                shortUrl
            });
        });
    };

    if (url.length <= 50000) {
        db.get('SELECT short_code FROM urls WHERE long_url = ?', [url], (err, row) => {
            if (!err && row) {
                const shortUrl = `${PUBLIC_BASE}/?v=${row.short_code}`;
                return res.json({
                    success: true,
                    id: row.short_code,
                    shortCode: row.short_code,
                    short_url: shortUrl,
                    shortUrl
                });
            }
            lookupOrInsert();
        });
    } else {
        lookupOrInsert();
    }
}

app.post('/api/v1/shorten', handleShorten);
app.post('/api/shorten', handleShorten);

/**
 * Short redirect: GET /s/:code -> https://magic.atpdev.dev/?v=:code
 */
app.get('/s/:code', (req, res) => {
    const code = String(req.params.code || '').trim();
    if (!code || !/^[a-zA-Z0-9_-]{3,32}$/.test(code)) {
        return res.status(404).send('URL Not Found');
    }
    return res.redirect(302, `${PUBLIC_BASE}/?v=${encodeURIComponent(code)}`);
});

app.listen(PORT, '127.0.0.1', () => {
    console.log(`Magic URL Shortener listening on http://127.0.0.1:${PORT}`);
});

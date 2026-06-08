/**
 * Helper script to get Google OAuth refresh token.
 * Usage: node scripts/setup-google.js
 */
require('dotenv').config();
const { google } = require('googleapis');
const http = require('http');
const url = require('url');
const readline = require('readline');

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI = 'http://localhost:3000/oauth2callback';

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('❌ Nastav GOOGLE_CLIENT_ID a GOOGLE_CLIENT_SECRET v .env');
  process.exit(1);
}

const oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);

const scopes = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/calendar.events',
];

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: scopes,
  prompt: 'consent',
});

console.log('\n🌐 Otevři tuto URL v prohlížeči:');
console.log(authUrl);
console.log('\n⏳ Čekám na autorizaci...\n');

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  
  if (parsedUrl.pathname === '/oauth2callback') {
    const code = parsedUrl.query.code;
    
    if (!code) {
      res.end('Chyba: žádný kód');
      return;
    }

    try {
      const { tokens } = await oauth2Client.getToken(code);
      
      console.log('\n✅ Úspěch! Přidej do .env:');
      console.log(`GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}`);
      console.log('\nTokeny:', tokens);
      
      res.end('<h1>✅ Hotovo! Můžeš zavřít okno.</h1>');
    } catch (error) {
      console.error('Chyba:', error);
      res.end('<h1>❌ Chyba</h1>');
    }
    
    server.close();
    process.exit(0);
  }
});

server.listen(3000, () => {
  console.log('Server běží na http://localhost:3000');
});

// Auto-open browser (optional)
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question('\nStiskni Enter pro ukončení (nebo počkej na autorizaci)...', () => {
  server.close();
  process.exit(0);
});

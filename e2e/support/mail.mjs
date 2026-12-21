import { createServer } from 'node:net';

const decodeHeader = (value) => {
  const match = /=\?UTF-8\?B\?(.+?)\?=/.exec(value);
  return match ? Buffer.from(match[1], 'base64').toString('utf8') : value;
};

/** Servidor SMTP de mentira: aceita qualquer mensagem e a guarda decodificada, para o teste ler o link. */
export function startSmtp(port, inbox) {
  const server = createServer((socket) => {
    let collecting = false;
    let raw = '';
    let to = '';
    let buffer = '';
    socket.write('220 letrimo-e2e ESMTP\r\n');
    socket.on('data', (chunk) => {
      buffer += chunk.toString();
      for (let index = buffer.indexOf('\r\n'); index >= 0; index = buffer.indexOf('\r\n')) {
        const line = buffer.slice(0, index);
        buffer = buffer.slice(index + 2);
        if (collecting) {
          if (line === '.') {
            collecting = false;
            const [head, ...bodyParts] = raw.split('\r\n\r\n');
            const subject = decodeHeader(/^Subject: (.*)$/m.exec(head)?.[1] ?? '');
            const text = Buffer.from(bodyParts.join('').replace(/\r\n/g, ''), 'base64').toString(
              'utf8',
            );
            inbox.push({ to, subject, text });
            raw = '';
            socket.write('250 queued\r\n');
          } else raw += `${line}\r\n`;
        } else if (line.startsWith('EHLO')) socket.write('250-letrimo-e2e\r\n250 AUTH LOGIN\r\n');
        else if (line.startsWith('MAIL FROM')) socket.write('250 ok\r\n');
        else if (line.startsWith('RCPT TO')) {
          to = /<(.+)>/.exec(line)?.[1] ?? '';
          socket.write('250 ok\r\n');
        } else if (line === 'DATA') {
          collecting = true;
          socket.write('354 go\r\n');
        } else if (line === 'QUIT') socket.end('221 bye\r\n');
        else socket.write('250 ok\r\n');
      }
    });
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

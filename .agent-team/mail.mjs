// Local mailbox, no daemon. Publish a complete file without replacing an existing message.
import { mkdirSync, readdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const [mode, recipient, id, kind, ...words] = process.argv.slice(2);
const types = new Set(['task','ack','progress','blocked','result','revise','accept','cancel']);
const task = /^B[0-9]{3,}$/;
if (!['read','send'].includes(mode) || !['A','B'].includes(recipient) ||
    (id !== undefined && !task.test(id)) ||
    (mode === 'send' && (!id || !types.has(kind) || !words.join(' ').trim()))) {
  console.error('node .agent-team/mail.mjs read A|B [B001]  /  send A|B B001 task|ack|progress|blocked|result|revise|accept|cancel "message"');
  process.exit(2);
}
const dir = fileURLToPath(new URL('./to-' + recipient.toLowerCase() + '/', import.meta.url));
mkdirSync(dir, { recursive:true });
const list = () => readdirSync(dir).filter(s => /^B\d{3,}-\d+-[a-z]+\.md$/.test(s) &&
  (!id || s.startsWith(id+'-'))).sort((a,b) => a.localeCompare(b,'en',{numeric:true}));
if (mode === 'read') {
  for (const name of list()) console.log(name+'\n'+readFileSync(join(dir,name),'utf8'));
} else {
  const n = Math.max(0, ...list().map(s => Number(s.split('-')[1]))) + 1;
  const stem = id+'-'+String(n).padStart(2,'0');
  // Reserve the sequence number before publishing, even if the writer restarts.
  const tmp = join(dir,'.'+stem+'.part');
  writeFileSync(tmp, new Date().toISOString()+'\n\n'+words.join(' ')+'\n', {flag:'wx'});
  if (list().some(s => s.startsWith(stem+'-'))) throw Error('Sequence already used. Check the inbox.');
  const name = stem+'-'+kind+'.md';
  renameSync(tmp,join(dir,name));
  console.log('→ '+recipient+' '+name);
}

// Blog üretici. Bağımlılık yok.
//   node tools/blog.mjs                      yazılardan sayfaları, RSS'i ve site haritasını üretir
//   node tools/blog.mjs denetle <dosya.md>   yayın öncesi kuralları denetler
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const POSTS = path.join(ROOT, 'blog', 'yazilar');
const SITE = 'https://bahadirgemalmaz.vercel.app';
const NAME = /^(\d{4}-\d{2}-\d{2})-([a-z0-9]+(?:-[a-z0-9]+){1,11})\.md$/;

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const inline = (s) =>
  esc(s)
    .replace(/\[([^\]]+)\]\(((?:https:\/\/|\/)[^\s)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const longDate = (d) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function parse(file) {
  const name = path.basename(file);
  const match = name.match(NAME);
  if (!match) throw new Error(`Dosya adı YYYY-AA-GG-kisa-baslik.md biçiminde olmalı: ${name}`);
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const front = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!front) throw new Error(`Başlık bilgisi (---) eksik: ${name}`);
  const meta = {};
  for (const line of front[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"(.*)"$/, '$1');
  }
  if (!meta.baslik || !meta.aciklama) throw new Error(`baslik ve aciklama zorunlu: ${name}`);
  return { date: match[1], slug: match[2], title: meta.baslik, description: meta.aciklama, body: front[2].trim() };
}

const toHtml = (md) =>
  md
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block.trim().split('\n');
      if (block.startsWith('## ')) return `<h2>${inline(block.slice(3).trim())}</h2>`;
      if (lines.every((l) => l.startsWith('- '))) return `<ul>\n${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('\n')}\n</ul>`;
      return `<p>${inline(lines.join(' '))}</p>`;
    })
    .join('\n');

function check(file) {
  const post = parse(file);
  const errors = [];
  const must = (ok, message) => ok || errors.push(message);
  const words = post.body.split(/\s+/).length;
  const links = [...post.body.matchAll(/\]\((\S+?)\)/g)].map((m) => m[1]);
  const [text, sources = ''] = post.body.split(/^## Kaynaklar$/m);
  const hosts = new Set([...sources.matchAll(/\]\(https:\/\/(?:www\.)?([^/)\s]+)/g)].map((m) => m[1]));

  must(post.title.length >= 20 && post.title.length <= 70, `Başlık 20-70 karakter olmalı, şu an ${post.title.length}`);
  must(post.description.length >= 90 && post.description.length <= 165, `Açıklama 90-165 karakter olmalı, şu an ${post.description.length}`);
  must(words >= 400 && words <= 1200, `Yazı 400-1200 kelime olmalı, şu an ${words}`);
  must((text.match(/^## /gm) || []).length >= 2, 'En az iki ara başlık olmalı');
  must(hosts.size >= 2, `"## Kaynaklar" altında en az iki farklı siteden kaynak olmalı, şu an ${hosts.size}`);
  must(links.every((l) => /^(https:\/\/|\/)/.test(l)), 'Bağlantılar https:// ya da / ile başlamalı');
  must(!/<[a-z!/]/i.test(post.body), 'HTML kullanılamaz');
  must(!/!\[/.test(post.body), 'Görsel kullanılamaz');
  must(!/^(#|###+) /m.test(post.body), 'Yalnızca ## düzeyinde başlık kullanılabilir');
  must(!/[\w.+-]+@[\w-]+\.\w+|(?:\+90|\b0)[\s(]*5\d{2}/.test(post.body), 'E-posta veya telefon numarası olamaz');
  const others = fs.readdirSync(POSTS).filter((f) => f.endsWith('.md') && f !== path.basename(file)).map((f) => parse(path.join(POSTS, f)));
  must(!others.some((o) => o.slug === post.slug || o.title === post.title), 'Aynı başlık ya da adresle bir yazı zaten var');
  const age = (Date.now() - Date.parse(`${post.date}T00:00:00+03:00`)) / 864e5;
  must(age > -1 && age < 4, `Dosya adındaki tarih bugüne ait olmalı: ${post.date}`);
  return errors;
}

const ld = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

const page = ({ title, description, url, type, schema, body }) => `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#8fd0c6">
<meta property="og:type" content="${type}">
<meta property="og:locale" content="tr_TR">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${SITE}/img/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="Bahadır Gemalmaz blog" href="/blog/rss.xml">
<link rel="preload" href="/fonts/archivo-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
${ld(schema)}
</head>
<body>
<a class="skip" href="#icerik">İçeriğe geç</a>
<header class="hero">
  <div class="top wrap">
    <p><a href="/">Bahadır Gemalmaz</a></p>
    <nav aria-label="Site bölümleri">
      <a href="/#isler">İşler</a>
      <a href="/blog/">Blog</a>
      <a href="/#iletisim">İletişim</a>
    </nav>
  </div>
${body}
</body>
</html>
`;

const AUTHOR = { '@type': 'Person', name: 'Bahadır Gemalmaz', url: `${SITE}/`, jobTitle: 'Full Stack Geliştirici' };

function postPage(post) {
  const url = `${SITE}/blog/${post.slug}/`;
  return page({
    title: `${post.title} | Bahadır Gemalmaz`,
    description: post.description,
    url,
    type: 'article',
    schema: {
      '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.description,
      datePublished: `${post.date}T09:00:00+03:00`, author: AUTHOR, image: `${SITE}/img/og.png`, mainEntityOfPage: url, inLanguage: 'tr-TR',
    },
    body: `  <div class="wrap post-head">
    <h1>${esc(post.title)}</h1>
    <p><time datetime="${post.date}">${longDate(post.date)}</time></p>
  </div>
</header>
<main id="icerik" class="wrap">
  <article class="post">
${toHtml(post.body)}
  </article>
  <aside class="post-end">
    <p>Bu yazı, Bahadır Gemalmaz'ın belirlediği yazım ilkeleriyle yapay zekâ tarafından hazırlandı ve otomatik yayınlandı.</p>
    <p><a href="/#iletisim">İşletmeniz için konuşalım</a></p>
    <p><a href="/blog/">Bütün yazılar</a></p>
  </aside>
</main>`,
  });
}

const list = (posts, tag) =>
  posts
    .map((p) => `<li><a href="/blog/${p.slug}/"><${tag}>${esc(p.title)}</${tag}></a><p>${esc(p.description)}</p><time datetime="${p.date}">${longDate(p.date)}</time></li>`)
    .join('\n');

function write(file, content) {
  const target = path.join(ROOT, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}

function build() {
  const posts = fs.readdirSync(POSTS).filter((f) => f.endsWith('.md')).sort().reverse().map((f) => parse(path.join(POSTS, f)));
  for (const post of posts) write(`blog/${post.slug}/index.html`, postPage(post));

  const description = 'Yapay zekâ ve yazılım gündemi, küçük işletmenin gözünden. Bahadır Gemalmaz\'dan her pazartesi bir yazı.';
  write('blog/index.html', page({
    title: 'Blog | Bahadır Gemalmaz',
    description,
    url: `${SITE}/blog/`,
    type: 'website',
    schema: { '@context': 'https://schema.org', '@type': 'Blog', name: 'Bahadır Gemalmaz blog', url: `${SITE}/blog/`, inLanguage: 'tr-TR', author: AUTHOR },
    body: `  <div class="wrap post-head">
    <h1>Teknoloji gündemi, esnafın gözünden</h1>
    <p>Her pazartesi bir gelişme ve küçük işletmenin işine ne katacağı.</p>
  </div>
</header>
<main id="icerik" class="wrap">
${posts.length ? `<ul class="posts">\n${list(posts, 'h2')}\n</ul>` : '<p class="posts">İlk yazı yakında burada.</p>'}
</main>`,
  }));

  write('blog/rss.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>Bahadır Gemalmaz blog</title><link>${SITE}/blog/</link><description>${esc(description)}</description><language>tr</language>
<atom:link href="${SITE}/blog/rss.xml" rel="self" type="application/rss+xml"/>
${posts.slice(0, 20).map((p) => `<item><title>${esc(p.title)}</title><link>${SITE}/blog/${p.slug}/</link><guid>${SITE}/blog/${p.slug}/</guid><pubDate>${new Date(`${p.date}T09:00:00+03:00`).toUTCString()}</pubDate><description>${esc(p.description)}</description></item>`).join('\n')}
</channel></rss>
`);

  const urls = [['/'], ['/blog/', posts[0]?.date], ...posts.map((p) => [`/blog/${p.slug}/`, p.date])];
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, d]) => `<url><loc>${SITE}${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);

  const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const latest = posts.length
    ? `\n  <section class="wrap latest">\n    <h2>Son yazılar</h2>\n<ul class="posts">\n${list(posts.slice(0, 3), 'h3')}\n</ul>\n    <p><a href="/blog/">Bütün yazılar</a></p>\n  </section>\n  `
    : '';
  write('index.html', home.replace(/(<!-- yazilar -->)[\s\S]*?(<!-- \/yazilar -->)/, (_, a, b) => a + latest + b));
  console.log(`${posts.length} yazı üretildi`);
}

const [command, file] = process.argv.slice(2);
if (command === 'denetle') {
  let errors;
  try { errors = check(path.resolve(file)); } catch (e) { errors = [e.message]; }
  if (errors.length) { console.error(errors.map((e) => `- ${e}`).join('\n')); process.exit(1); }
  console.log('Denetim geçti');
} else build();

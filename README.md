# bahadirgemalmaz

Bahadır Gemalmaz'ın kişisel sitesi: https://bahadirgemalmaz.vercel.app

Derleme adımı yok: düz HTML, CSS ve JavaScript. `main` dalına gönderilen her değişiklik Vercel'de yayınlanır.

Yerelde açmak için `npx serve .`

Yazı tipi Archivo'dur (SIL Open Font License, `fonts/OFL.txt`).

## Haftalık blog

Her pazartesi bir bulut görevi `blog/YAZIM.md` kılavuzuna göre tek bir yazı hazırlar ve `claude/...` dalına gönderir. `.github/workflows/haftalik-yazi.yml` yazıyı denetler; geçerse `tools/blog.mjs` sayfaları, RSS'i ve site haritasını üretir ve yazı yayına girer. Geçmezse yayınlanmaz ve GitHub e-posta ile bildirir.

Bir yazıyı kaldırmak için `blog/yazilar/` altındaki dosyasını ve `blog/<adres>/` klasörünü silip `node tools/blog.mjs` çalıştırın.

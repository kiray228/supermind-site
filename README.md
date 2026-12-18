# supermind.kz

Сайт SuperMind. Страницы собираются скриптом `build.mjs` из `content/<язык>/*.html` (ru — в корне, en — `/en/`, kk — `/kk/`, es — `/es/`): в каждом файле JSON-шапка в комментарии (title, description, h1, faq…) и HTML. Сборщик добавляет мета-теги, hreflang, разметку schema.org (компания, приложение, FAQ, хлебные крошки, статьи), а также `sitemap.xml`, `robots.txt` (открыт для поисковиков и ИИ-ботов), `llms.txt`, `llms-full.txt` и ключ IndexNow. Факты о продукте для текстов — `content/FACTS.md`; вступление для ИИ — `content/llms-intro.md`. Файлы подтверждения поисковиков — в `static/`.

Локально: `node build.mjs` → `out/`.

Публикация (GitHub Pages, `.github/workflows/pages.yml`): при push, вручную и по расписанию (каждые 20 минут, только если в приложении kiray228/supermind есть новый коммит). Веб-версия приложения собирается из kiray228/supermind в `/app/`; политика конфиденциальности, поддержка и удаление аккаунта — в корне. После публикации (кроме запусков по расписанию) адреса из sitemap отправляются в IndexNow (Bing, Яндекс и др.).

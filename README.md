# Санки с горы — прототип Telegram Mini App

## Локально
    npm install
    npm run dev

## Публикация
1. Создайте репозиторий на GitHub (для Pages на бесплатном тарифе — публичный).
2. Settings → Pages → Source: **GitHub Actions**.
3. Загрузите все файлы, включая папку `.github`, в ветку `main`:

       git init -b main && git add . && git commit -m init
       git remote add origin https://github.com/ВАШ_ЛОГИН/ИМЯ.git
       git push -u origin main
4. Дождитесь зелёной галочки в Actions. Адрес: https://ВАШ_ЛОГИН.github.io/ИМЯ/

## Бот
1. @BotFather → /newbot. Токен игре не нужен, в репозиторий его не добавляйте.
2. /mybots → бот → Bot Settings → Menu Button: укажите адрес Pages.
3. По желанию /newapp, затем впишите ссылку `t.me/бот/имя` в `gameUrl` (src/config.ts).

Все игровые числа — в `src/config.ts`.

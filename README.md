# Rich Speed

Android-приложение с игрой, веб-ассетами и исходным кодом Android в этом репозитории.

## Скачать APK

Откройте **Actions → Build APK**, выберите последний успешный запуск и скачайте артефакт **RichSpeed-apk**. Внутри находится `app-debug.apk`. Установите APK на Android, разрешив установку приложений из этого источника.

Сборка запускается автоматически при push и вручную через **Run workflow**.

## Собрать локально

Требуются JDK 17, Android SDK (platform 34 и build-tools 34.0.0) и Gradle 8.9:

```sh
cd android
gradle :app:assembleDebug
```

APK появится в `android/app/build/outputs/apk/debug/app-debug.apk`.

## Проверить в браузере

```sh
python3 -m http.server -d www 8000
```

Откройте http://localhost:8000 в браузере с поддержкой WebGL2.

## Онлайн-функции

Мультиплеер, профиль и рекорды требуют настройки Firebase: включите Anonymous Authentication, Firestore и Realtime Database, примените правила из `Cloud/` и внесите настройки проекта в `www/config.js`. Без Firebase игра доступна офлайн.

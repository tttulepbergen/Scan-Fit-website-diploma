# Scan-Fit-website-diploma

# Scan-Fit-website-diploma

## Как запустить проект локально

### 1. Требования

- Node.js 18+
- Corepack (обычно уже встроен в Node)

Проверка версии Node:

```bash
node -v
```

Если `pnpm` не найден, используйте запуск через Corepack:

```bash
corepack enable
```

### 2. Установка зависимостей

В корне проекта выполните:

```bash
corepack pnpm install
```

### 3. Запуск в режиме разработки

```bash
corepack pnpm dev
```

После запуска откройте:

http://localhost:8080

## Полезные команды

```bash
corepack pnpm build      # production build
corepack pnpm start      # запуск production-сервера
corepack pnpm typecheck  # проверка TypeScript
corepack pnpm test       # запуск тестов
```

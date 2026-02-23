# WB Tariffs Service

Сервис для автоматического получения тарифов Wildberries и синхронизации данных с Google Sheets.

## Описание

Приложение выполняет две основные задачи:
1. **Регулярное получение тарифов WB** - ежечасно запрашивает данные о тарифах коробов через API Wildberries и сохраняет их в PostgreSQL
2. **Синхронизация с Google Sheets** - регулярно обновляет данные в указанных Google таблицах, сортируя записи по коэффициенту

В проекте настроены контейнеры для PostgreSQL и приложения на Node.js.
Для взаимодействия с БД используется Knex.js.
В контейнере app используется build для приложения на TypeScript.

## Технологии

- **Node.js** + **TypeScript**
- **PostgreSQL** - хранение данных
- **Knex.js** - работа с БД и миграции
- **Google Sheets API** - интеграция с таблицами
- **node-cron** - планировщик задач
- **Docker** + **Docker Compose** - контейнеризация

## Структура проекта

```
btlz-wb-test/
├── src/
│   ├── config/          # Конфигурация БД и Google Sheets
│   ├── db/
│   │   ├── migrations/  # Миграции базы данных
│   │   └── queries.ts   # Репозиторий для работы с тарифами
│   ├── services/        # Бизнес-логика
│   ├── scheduler/       # Планировщик cron задач
│   ├── types/           # TypeScript типы
│   └── index.ts         # Точка входа
├── docker-compose.yml
├── Dockerfile
├── package.json
├── tsconfig.json
└── .env.example
```

## Требования

- Docker и Docker Compose
- Google Cloud Service Account с доступом к Google Sheets API

## Установка

### 1. Клонировать репозиторий

```
git clone <your-repo-url>
cd btlz-wb-test
```

### 2. Настроить переменные окружения

Скопируйте `.env.example` в `.env` и заполните необходимые данные:

```env
# Database
DB_HOST=postgres
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=postgres

# Wildberries API токен
WB_API_TOKEN=ваш_токен_wb

# Google Sheets ID (можно указать несколько через запятую)
GOOGLE_SHEETS_IDS=id_таблицы_1,id_таблицы_2
GOOGLE_APPLICATION_CREDENTIALS=./google-credentials.json

# Расписание (cron синтаксис)
FETCH_TARIFFS_CRON=0 * * * *        # Каждый час
UPDATE_SHEETS_CRON=*/30 * * * *     # Каждые 30 минут

# Запуск задач при старте приложения
RUN_ON_STARTUP=true
```

### 3. Настроить Google Sheets API

1. Перейдите в [Google Cloud Console](https://console.cloud.google.com/)
2. Создайте новый проект
3. Включите **Google Sheets API**
4. Создайте **Service Account** (IAM & Admin → Service Accounts → Create Service Account)
5. Скачайте JSON ключ и сохраните как `google-credentials.json` в корне проекта
6. Откройте ваши Google таблицы и дайте доступ (Share) email'у сервисного аккаунта с правами редактора
7. В каждой таблице создайте лист с названием `stocks_coefs`

## Запуск

### Запуск приложения

Для запуска приложения выполните команду:

```bash
docker compose up
```

Приложение автоматически:
- Подключится к базе данных PostgreSQL
- Выполнит миграции базы данных
- Инициализирует сервисы
- Запустит планировщик задач
- Выполнит начальную загрузку данных (если `RUN_ON_STARTUP=true`)

### Запуск в фоновом режиме

```bash
docker compose up -d
```

### Просмотр логов

```bash
docker compose logs -f app
```

### Остановка

```bash
docker compose down
```

### Остановка с удалением данных БД

```bash
docker compose down -v
```

## Проверка функционирования

### Проверка подключения к БД

После запуска приложения проверьте логи:

```bash
docker compose logs app
```

Должны появиться сообщения:
- `✓ Database connection established`
- `✓ Migrations completed`

### Проверка получения данных

В логах должно появиться сообщение:
- `✓ Successfully fetched tariffs from WB API for date: YYYY-MM-DD`
- `✓ Successfully saved N tariff records for date: YYYY-MM-DD`

### Проверка обновления Google Sheets

В логах должно появиться сообщение:
- `✓ Updated spreadsheet <ID> with N records`
- `✓ All spreadsheets updated successfully`

### Проверка данных в БД

Подключитесь к базе данных:

```bash
docker compose exec postgres psql -U postgres -d postgres
```

Выполните запрос:

```sql
SELECT COUNT(*) FROM tariffs;
SELECT * FROM tariffs ORDER BY date DESC, coefficient ASC LIMIT 10;
```

## Расписание задач

По умолчанию:
- **Получение тарифов**: каждый час в начале часа (`0 * * * *`)
- **Обновление Google Sheets**: каждые 30 минут (`*/30 * * * *`)

Расписание можно изменить через переменные окружения `FETCH_TARIFFS_CRON` и `UPDATE_SHEETS_CRON` в формате cron.

## Структура данных

### Таблица `tariffs`

- `id` - уникальный идентификатор
- `date` - дата тарифа
- `warehouse_name` - название склада
- `box_delivery_base` - базовая стоимость доставки короба
- `box_delivery_liter` - стоимость доставки за литр
- `box_storage_base` - базовая стоимость хранения короба
- `box_storage_liter` - стоимость хранения за литр
- `coefficient` - рассчитанный коэффициент
- `created_at` - время создания записи
- `updated_at` - время последнего обновления

### Формула коэффициента

```
coefficient = (box_delivery_base + box_storage_base) / (box_delivery_liter + box_storage_liter)
```

Если знаменатель равен 0, коэффициент равен числителю.

### Google Sheets

Данные в Google Sheets сортируются по возрастанию коэффициента и содержат следующие колонки:
- Date
- Warehouse Name
- Box Delivery Base
- Box Delivery Liter
- Box Storage Base
- Box Storage Liter
- Coefficient

## Устранение неполадок

### Ошибка подключения к БД

Убедитесь, что контейнер PostgreSQL запущен:

```bash
docker compose ps
```

### Ошибка авторизации WB API

Проверьте, что токен указан в `.env` файле и действителен.

### Ошибка доступа к Google Sheets

1. Убедитесь, что файл `google-credentials.json` существует
2. Проверьте, что сервисный аккаунт имеет доступ к таблицам
3. Убедитесь, что лист `stocks_coefs` существует в каждой таблице

### Ошибки миграций

Если миграции не выполняются, можно выполнить их вручную:

```bash
docker compose exec app npm run migrate:latest
```

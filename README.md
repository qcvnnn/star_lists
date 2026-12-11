# Каталог звёзд

Веб-интерфейс на FastAPI и Jinja2: лента и каталог звёздных систем, фильтр по дате и страница черновика.

[Ветка REST API](https://github.com/qcvnnn/star_lists/tree/feature/rest-api)

## Запуск

Python 3.10+. Команды для PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install fastapi uvicorn jinja2
python main.py
```

Откройте:

- `http://127.0.0.1:8000/feed` — лента;
- `http://127.0.0.1:8000/catalog` — каталог;
- `http://127.0.0.1:8000/draft` — черновик.

В текущей ветке `requirements.txt` пустой, поэтому зависимости перечислены в команде установки. Запускать нужно из корня проекта.

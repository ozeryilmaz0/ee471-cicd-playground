This is a major (breaking change) update

This is a feature update

This is a bug fix

# ee471-cicd-playground

Playground repository for the EE471 Week 11 in-class exercise (GitHub CI/CD).
It contains the Django 6.0 polls backend from Week 10 plus a `GET /version/` endpoint.

## Run locally

```powershell
py -3.12 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe manage.py migrate
.venv\Scripts\python.exe manage.py runserver 8000
.venv\Scripts\python.exe manage.py test
```

| Method | URL | Result |
|--------|-----|--------|
| GET | `/version/` | `{"version": "<VERSION file>", "app": "ee471-cicd-playground"}` |
| GET | `/polls/` | Latest five published questions |
| GET | `/polls/<id>/` | Voting form |
| POST | `/polls/<id>/vote/` | Vote, redirects to results |
| GET | `/polls/<id>/results/` | Vote counts |
| GET | `/admin/` | Django admin |

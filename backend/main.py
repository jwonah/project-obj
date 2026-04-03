import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, field_validator
from dotenv import load_dotenv
from psycopg_pool import ConnectionPool

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def _with_sslmode_require(url: str) -> str:
    # Supabase Postgres requires SSL. Add sslmode=require unless already present.
    if "sslmode=" in url:
        return url
    joiner = "&" if "?" in url else "?"
    return f"{url}{joiner}sslmode=require"


DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
DATABASE_URL = _with_sslmode_require(DATABASE_URL) if DATABASE_URL else ""

# If DATABASE_URL isn't set, we fall back to in-memory tasks (useful for quick local dev).
tasks: list[dict] = []
pool: ConnectionPool | None = None


@app.on_event("startup")
def _startup() -> None:
    global pool
    if not DATABASE_URL:
        return

    pool = ConnectionPool(conninfo=DATABASE_URL, min_size=1, max_size=5, open=True)
    with pool.connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                create table if not exists tasks (
                  task_id bigserial primary key,
                  task_title text not null,
                  task_desc text not null default '',
                  created_at timestamptz not null default now()
                )
                """
            )
            cur.execute("create index if not exists tasks_created_at_idx on tasks (created_at desc)")
            conn.commit()


@app.on_event("shutdown")
def _shutdown() -> None:
    global pool
    if pool is not None:
        pool.close()
        pool = None


class TaskIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    task_title: str = Field(min_length=1, max_length=200)
    task_desc: str = Field(default="", max_length=1000)

    @field_validator("task_title")
    @classmethod
    def text_not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("task_title cannot be blank")
        return value


@app.get("/tasks")
def list_tasks():
    if pool is None:
        return tasks

    with pool.connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "select task_id, task_title, task_desc, created_at from tasks order by task_id asc"
            )
            rows = cur.fetchall()
    return [
        {
            "task_id": r[0],
            "task_title": r[1],
            "task_desc": r[2],
            "created_at": r[3].isoformat(),
        }
        for r in rows
    ]


@app.post("/tasks", status_code=201)
def add_task(task: TaskIn):
    if pool is None:
        task_id = len(tasks) + 1
        record = {
            "task_id": task_id,
            "task_title": task.task_title,
            "task_desc": task.task_desc,
            "created_at": None,
        }
        tasks.append(record)
        return {"status": "added", "task": record, "count": len(tasks)}

    with pool.connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                insert into tasks (task_title, task_desc)
                values (%s, %s)
                returning task_id, task_title, task_desc, created_at
                """,
                (task.task_title, task.task_desc),
            )
            row = cur.fetchone()
            conn.commit()
    return {
        "status": "added",
        "task": {
            "task_id": row[0],
            "task_title": row[1],
            "task_desc": row[2],
            "created_at": row[3].isoformat(),
        },
        "count": None,
    }


@app.get("/hello")
def read_root():
    return {"message": "hello"}

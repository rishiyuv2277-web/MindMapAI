import os
import tempfile
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import declarative_base, sessionmaker

DB_HOST = os.getenv("DB_HOST")
DB_USER = os.getenv("DB_USER")
DB_PASSWORD = os.getenv("DB_PASSWORD")
DB_NAME = os.getenv("DB_NAME")
DB_PORT = os.getenv("DB_PORT", "3306")

_missing = [
    name
    for name, value in {
        "DB_HOST": DB_HOST,
        "DB_USER": DB_USER,
        "DB_PASSWORD": DB_PASSWORD,
        "DB_NAME": DB_NAME,
    }.items()
    if not value
]
if _missing:
    # Fails loudly in the Render logs instead of a mysterious 500 later
    raise RuntimeError(
        "Missing database environment variables: " + ", ".join(_missing)
    )

# URL.create escapes special characters in the password (@, :, / ...)
DATABASE_URL = URL.create(
    drivername="mysql+pymysql",
    username=DB_USER,
    password=DB_PASSWORD,
    host=DB_HOST,
    port=int(DB_PORT),
    database=DB_NAME,
)


def _ssl_args() -> dict:
    """
    Aiven MySQL only accepts TLS connections.
    NOTE: PyMySQL treats an EMPTY ssl dict as "no TLS", so it must be non-empty.

    Preferred: set DB_SSL_CA on Render to the full text of Aiven's ca.pem
    (or commit a ca.pem file next to this file). Without it, the connection is
    still encrypted but the server certificate is not verified.
    """
    ca_text = os.getenv("DB_SSL_CA")
    if ca_text:
        ca_text = ca_text.replace("\\n", "\n")
        tmp = tempfile.NamedTemporaryFile(
            mode="w", suffix=".pem", delete=False
        )
        tmp.write(ca_text)
        tmp.close()
        return {"ssl": {"ca": tmp.name}}

    ca_file = Path(__file__).resolve().parent / "ca.pem"
    if ca_file.exists():
        return {"ssl": {"ca": str(ca_file)}}

    print("WARNING: no Aiven CA certificate found; using TLS without verification.")
    return {"ssl": {"check_hostname": False}}


engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=280,  # Aiven closes idle connections
    connect_args={**_ssl_args(), "connect_timeout": 15},
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

Base = declarative_base()
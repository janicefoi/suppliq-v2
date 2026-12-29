from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # ── App ────────────────────────────────────────────────────────────────
    app_name: str = "SUPPLIQ AI"
    app_version: str = "0.1.0"
    debug: bool = False

    # ── Database (same Postgres as Next.js) ───────────────────────────────
    database_url: str  # e.g. postgresql://user:pass@localhost:5435/suppliq_dev

    # ── Anthropic ─────────────────────────────────────────────────────────
    # Optional. Without it the service still starts and every computed result
    # is unaffected: classification, forecasts, reorder points and anomaly
    # detection are arithmetic, not inference. Only the Claude-written notes
    # are skipped, which utils.llm.is_configured() already gates (see
    # abc_xyz.py, reorder.py and routers/health.py). Requiring it here meant a
    # missing key took the whole service down at import time, which is a poor
    # trade for a feature that three call sites already treat as optional.
    anthropic_api_key: str = ""
    claude_model: str = "claude-opus-5"  # model used for analysis

    # ── Service boundary ──────────────────────────────────────────────────
    # Shared secret the Next.js app must send on every data request. Must match
    # AI_SERVICE_TOKEN on the Next.js deployment. Empty means the service
    # refuses all data requests rather than serving every tenant openly.
    ai_service_token: str = ""

    # ── Next.js origin (for CORS) ─────────────────────────────────────────
    nextjs_origin: str = "http://localhost:3000"

    # ── External data sources ─────────────────────────────────────────────
    # Alpha Vantage - free commodity & FX rates (https://www.alphavantage.co)
    alpha_vantage_api_key: str = ""

    # NewsAPI - supply chain & industry headlines (https://newsapi.org)
    news_api_key: str = ""

    # OpenWeatherMap - weather-driven demand signals (https://openweathermap.org)
    openweather_api_key: str = ""

    # Exchange Rates API - EUR/USD/GBP live rates (https://exchangeratesapi.io)
    exchange_rates_api_key: str = ""

    # ── Scheduler ─────────────────────────────────────────────────────────
    # How often (in minutes) the background forecast job runs
    forecast_interval_minutes: int = 60


    @field_validator("database_url", mode="before")
    @classmethod
    def _clean_dsn(cls, value):
        """
        Strips the characters shell quoting leaves on a pasted connection
        string.

        A leading "=", quote or space makes asyncpg fail with
        `invalid DSN: scheme is expected to be either "postgresql" or
        "postgres", got ''`, which names neither the variable nor the stray
        character and sends you looking at TLS settings instead. The same
        mishap cost a debugging session on the Prisma side, where it surfaced
        as an equally unhelpful P1013.

        Deliberately does not raise on a still-invalid value: init_pool logs
        the connection error and the service starts degraded, which is more
        diagnosable than refusing to boot.
        """
        if not isinstance(value, str):
            return value
        return value.strip().strip("'\"").lstrip("=").strip()


settings = Settings()

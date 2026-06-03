from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from .config_guard import NotConfiguredError


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(NotConfiguredError)
    async def not_configured_handler(_request: Request, _exc: NotConfiguredError):
        return JSONResponse(status_code=403, content={"error": "not_configured"})

    @app.exception_handler(RequestValidationError)
    async def validation_handler(_request: Request, exc: RequestValidationError):
        details = []
        for err in exc.errors():
            cleaned = {k: v for k, v in err.items() if k != "ctx"}
            cleaned["msg"] = err.get("msg", str(err))
            details.append(cleaned)
        return JSONResponse(
            status_code=400,
            content={"error": "Validation failed", "details": details},
        )

    @app.exception_handler(Exception)
    async def generic_handler(_request: Request, exc: Exception):
        return JSONResponse(status_code=500, content={"error": str(exc)})

import os
import uvicorn

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 3001))
    # Auto-reload is handy for local development but should stay off in
    # containers/production. Enable with RELOAD=true.
    reload = os.environ.get("RELOAD", "false").lower() in ("1", "true", "yes")
    uvicorn.run(
        "app.app:create_app",
        factory=True,
        host="0.0.0.0",
        port=port,
        reload=reload,
    )

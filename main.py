from fastapi import Depends, FastAPI

from modules.auth.api_key import require_api_key
from modules.auth.routes import router as auth_router
from modules.branches.routes import router as branches_router
from modules.billing.routes import router as billing_router
from modules.billing.setup import router as setup_router
from modules.loyalty.routes import router as loyalty_router
from modules.mobile.routes import router as mobile_router
from modules.notifications.routes import router as notifications_router
from modules.orders.routes import router as orders_router
from modules.qr.routes import router as qr_router
from modules.screens.routes import router as screens_router
from modules.stores.routes import router as stores_router
from modules.team.routes import router as team_router
from modules.wallet.routes import router as wallet_router

from modules.pager import lifespan, router as pager_router

app = FastAPI(title="QREADER API", lifespan=lifespan)

# Every /api/v1 route needs the web server's key (see modules/auth/api_key.py).
protected = [Depends(require_api_key)]
app.include_router(pager_router, prefix="/api/v1", dependencies=protected)
app.include_router(auth_router, prefix="/api/v1", dependencies=protected)
app.include_router(orders_router, prefix="/api/v1", dependencies=protected)
app.include_router(qr_router, prefix="/api/v1", dependencies=protected)
app.include_router(notifications_router, prefix="/api/v1", dependencies=protected)
app.include_router(stores_router, prefix="/api/v1", dependencies=protected)
app.include_router(team_router, prefix="/api/v1", dependencies=protected)
app.include_router(screens_router, prefix="/api/v1", dependencies=protected)
app.include_router(loyalty_router, prefix="/api/v1", dependencies=protected)
app.include_router(mobile_router, prefix="/api/v1", dependencies=protected)
app.include_router(branches_router, prefix="/api/v1", dependencies=protected)
app.include_router(wallet_router, prefix="/api/v1", dependencies=protected)
app.include_router(billing_router, prefix="/api/v1", dependencies=protected)
app.include_router(setup_router, prefix="/api/v1", dependencies=protected)

@app.get("/health")
def health_check():
    return {"status": "healthy"}

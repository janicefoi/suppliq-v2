"""
Shared-secret authentication for the service boundary.

Every data endpoint here takes an organisation id in its path, for example
/optimize/reorder/{organization_id}, and returns that tenant's sales, stock,
suppliers and expenses. The organisation is asserted by the caller rather than
proven, which is fine while the service is only reachable from the Next.js app
and fatal the moment it is on the public internet: anyone who guesses or
obtains an organisation id reads that tenant's books.

The Next.js app is the only legitimate caller, and it already authenticates
the end user and derives the organisation id from their session. So the
boundary needs to establish just one thing: that the request really came from
that app. A shared secret in a header does this with no key distribution and
no token lifecycle.

Deliberately not solved here:

  - This authenticates the caller, not the organisation. A compromised secret
    grants access to every tenant. Signing the organisation id into a
    short-lived JWT would scope it properly, and is the right next step if
    this ever serves more than one trusted client.
  - The secret does not rotate. Rotating means setting the new value on both
    services, so plan a brief window where both are accepted if that matters.

Set AI_SERVICE_TOKEN to the same value on this service and on the Next.js
deployment. If it is unset here the service refuses to start, rather than
silently serving every organisation to anyone who asks.
"""

import hmac

from fastapi import Header, HTTPException, status

from config import settings

EXPECTED_HEADER = "x-suppliq-token"


def require_service_token(
    x_suppliq_token: str | None = Header(default=None, alias=EXPECTED_HEADER),
) -> None:
    """
    FastAPI dependency. Rejects anything without the shared secret.

    Compared with hmac.compare_digest rather than ==, so the comparison does
    not leak the secret's length or contents through timing.
    """
    expected = settings.ai_service_token

    if not expected:
        # Fail closed. An empty expected value with a plain equality check
        # would otherwise let a caller in by sending nothing at all.
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service token not configured",
        )

    if not x_suppliq_token or not hmac.compare_digest(x_suppliq_token, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing service token",
        )

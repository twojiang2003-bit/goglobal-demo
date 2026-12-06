"""Zhihu identity for the public training game. Only the display profile is retained."""
from base64 import urlsafe_b64decode, urlsafe_b64encode
import hmac
import json
import os
from secrets import token_urlsafe
from time import time
from urllib.parse import urlencode, urlsplit

from fastapi import Request
from fastapi.responses import RedirectResponse
import httpx


PROFILE = "__Host-goglobal_zhihu"
OAUTH = "__Host-goglobal_zhihu_state"


def install_zhihu_login(app, origin, secret, guest_token):
    app_id = os.getenv("ZHIHU_OAUTH_APP_ID", "1573")
    callback = (origin or "") + "/auth/callback"

    def configured():
        return bool(secret and origin and urlsplit(origin).scheme == "https" and app_id.isdigit() and
                    os.getenv("ZHIHU_OAUTH_APP_KEY") and os.getenv("ZHIHU_ACCESS_SECRET"))

    def signature(name, payload):
        return hmac.digest(secret.encode(), (name + ":" + payload).encode(), "sha256").hex()

    def write_claims(response, cookie_name, guest, duration, **data):
        claims = {"guest": guest, "expiry": time() + duration, **data}
        payload = urlsafe_b64encode(json.dumps(claims, separators=(",", ":")).encode()).decode()
        response.set_cookie(cookie_name, payload + "." + signature(cookie_name, payload), max_age=duration,
                            secure=True, httponly=True, samesite="lax")

    def read_claims(request, name):
        guest = guest_token(request)
        payload, _, received = request.cookies.get(name, "").partition(".")
        if not guest or not received or len(payload) > 4096 or not hmac.compare_digest(
                signature(name, payload).encode(), received.encode()):
            return None
        try:
            claims = json.loads(urlsafe_b64decode(payload))
            return claims if claims["guest"] == guest and claims["expiry"] > time() else None
        except (ValueError, KeyError, TypeError):
            return None

    def profile(request):
        claims = read_claims(request, PROFILE)
        return {"name": claims["name"], "avatar": claims["avatar"]} if claims else None

    def finish(message):
        response = RedirectResponse("/play/?zhihu=" + message, status_code=303,
                                    headers={"Cache-Control": "no-store", "Referrer-Policy": "no-referrer"})
        response.delete_cookie(OAUTH, secure=True, httponly=True)
        return response

    @app.get("/auth/zhihu", include_in_schema=False)
    def start_zhihu(request: Request):
        guest = guest_token(request)
        if not configured() or not guest:
            return finish("unavailable")
        state = token_urlsafe(32)
        query = urlencode({"app_id": app_id, "redirect_uri": callback, "response_type": "code", "state": state})
        response = RedirectResponse("https://openapi.zhihu.com/authorize?" + query,
                                    headers={"Cache-Control": "no-store", "Referrer-Policy": "no-referrer"})
        write_claims(response, OAUTH, guest, 600, state=state)
        return response

    @app.get("/auth/callback", include_in_schema=False)
    def finish_zhihu(request: Request, authorization_code: str = "", code: str = "", state: str = ""):
        attempt = read_claims(request, OAUTH)
        code = authorization_code or code
        if not configured():
            return finish("unavailable")
        if not attempt or not hmac.compare_digest(attempt["state"].encode(), state.encode()):
            return finish("state")
        if not code or len(code) > 2048:
            return finish("cancelled")
        try:
            with httpx.Client(timeout=7) as client:
                token_reply = client.post("https://openapi.zhihu.com/access_token", data={
                    "app_id": app_id, "app_key": os.environ["ZHIHU_OAUTH_APP_KEY"], "grant_type": "authorization_code",
                    "redirect_uri": callback, "code": code})
                token_reply.raise_for_status()
                payload = token_reply.json()
                credentials = payload.get("data") or payload.get("Data") or payload
                user_reply = client.get("https://openapi.zhihu.com/user", headers={
                    "Authorization": "Bearer " + os.environ["ZHIHU_ACCESS_SECRET"],
                    "X-OAuth-Token": credentials["access_token"], "X-Request-Timestamp": str(int(time()))})
                user_reply.raise_for_status()
                payload = user_reply.json()
                user = payload.get("data") or payload.get("Data") or payload.get("user") or {}
            name = user.get("name") or user.get("Fullname") or user.get("fullname")
            name = " ".join(name.split())[:40] if isinstance(name, str) else ""
            if not name:
                return finish("failed")
            avatar = user.get("avatar_url") or user.get("AvatarUrl") or ""
            image = urlsplit(avatar) if isinstance(avatar, str) else urlsplit("")
            if image.scheme != "https" or not (image.hostname or "").endswith(".zhimg.com"):
                avatar = ""
            duration = min(86400, int(credentials.get("expires_in", 3600)))
            if duration <= 0:
                return finish("failed")
            response = finish("ok")
            write_claims(response, PROFILE, attempt["guest"], duration, name=name, avatar=avatar[:400])
            return response
        except (httpx.HTTPError, ValueError, KeyError, AttributeError, TypeError):
            return finish("failed")

    return profile, configured

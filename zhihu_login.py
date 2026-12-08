"""Zhihu identity for the public training game. Only the display profile is retained."""
from base64 import urlsafe_b64decode, urlsafe_b64encode
import hmac
import json
import logging
import os
from secrets import token_urlsafe
from time import time
from urllib.parse import urlencode, urlsplit

from fastapi import Request
from fastapi.responses import RedirectResponse
import httpx


PROFILE = "__Host-goglobal_zhihu"
OAUTH = "__Host-goglobal_zhihu_state"
logger = logging.getLogger("uvicorn.error")


def response_object(payload):
    if not isinstance(payload, dict):
        raise ValueError("Expected a Zhihu response object")
    for key in ("data", "Data", "user"):
        if isinstance(payload.get(key), dict):
            return payload[key]
    return payload


def zhihu_avatar(value):
    if not isinstance(value, str) or len(value) > 400:
        return ""
    try:
        image = urlsplit(value)
    except ValueError:
        return ""
    if image.scheme == "https" and (image.hostname or "").endswith(".zhimg.com") and not image.username:
        return value
    return ""


def install_zhihu_login(app, origin, secret, guest_token):
    app_id = os.getenv("ZHIHU_OAUTH_APP_ID", "1573")
    callback = (origin or "") + "/auth/callback"

    def configured():
        return bool(secret and origin and urlsplit(origin).scheme == "https" and app_id.isdigit() and
                    os.getenv("ZHIHU_OAUTH_APP_KEY"))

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
        stage = "exchange"
        try:
            with httpx.Client(timeout=10) as client:
                token_reply = client.post("https://openapi.zhihu.com/access_token", data={
                    "app_id": app_id, "app_key": os.environ["ZHIHU_OAUTH_APP_KEY"], "grant_type": "authorization_code",
                    "redirect_uri": callback, "code": code})
                token_reply.raise_for_status()
                credentials = response_object(token_reply.json())
                access_token = credentials.get("access_token")
                duration = min(86400, int(credentials.get("expires_in", 3600)))
                if not isinstance(access_token, str) or not access_token or duration <= 0:
                    raise ValueError("Missing or expired OAuth token")
                stage = "profile"
                user_reply = client.get("https://openapi.zhihu.com/user", headers={
                    "Authorization": "Bearer " + access_token})
                user_reply.raise_for_status()
                user = response_object(user_reply.json())
            name = user.get("fullname") or user.get("Fullname") or user.get("name")
            name = " ".join(name.split())[:40] if isinstance(name, str) else ""
            uid, hash_id = user.get("uid"), user.get("hash_id")
            valid_uid = type(uid) is int and uid > 0 or isinstance(uid, str) and uid.isdecimal() and uid.strip("0")
            if not name or not (valid_uid or isinstance(hash_id, str) and hash_id.strip()):
                raise ValueError("Missing verified Zhihu name or account identifier")
            avatar = zhihu_avatar(user.get("avatar_path") or user.get("avatar_url") or user.get("AvatarUrl"))
            response = finish("ok")
            write_claims(response, PROFILE, attempt["guest"], duration, name=name, avatar=avatar)
            return response
        except (httpx.HTTPError, ValueError, TypeError) as error:
            status = error.response.status_code if isinstance(error, httpx.HTTPStatusError) else "none"
            logger.warning("Zhihu OAuth stage=%s error=%s upstream_status=%s", stage, type(error).__name__, status)
            return finish(stage)

    return profile, configured

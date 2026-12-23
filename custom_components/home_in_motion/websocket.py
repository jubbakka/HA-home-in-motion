"""WebSocket API used by the panel and the card."""

from __future__ import annotations

import json
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import (
    async_dispatcher_connect,
    async_dispatcher_send,
)

from .const import (
    DOMAIN,
    MAX_IMAGE_BYTES,
    MAX_PLAN_BYTES,
    SIGNAL_UPDATED,
)

IMAGE_PREFIXES = (
    "data:image/jpeg;base64,",
    "data:image/png;base64,",
    "data:image/webp;base64,",
)


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the commands."""
    for command in (
        ws_get,
        ws_save,
        ws_image_get,
        ws_image_save,
        ws_sky,
        ws_subscribe,
    ):
        websocket_api.async_register_command(hass, command)


def _data(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> dict[str, Any] | None:
    if (data := hass.data.get(DOMAIN)) is None:
        connection.send_error(msg["id"], "not_loaded", "Home in Motion is not loaded")
    return data


@websocket_api.websocket_command({vol.Required("type"): "home_in_motion/get"})
@callback
def ws_get(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the plan, or None before the first save."""
    if (data := _data(hass, connection, msg)) is not None:
        connection.send_result(msg["id"], {"plan": data["plan"]})


@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): "home_in_motion/save", vol.Required("plan"): dict}
)
@websocket_api.async_response
async def ws_save(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Store the plan."""
    if (data := _data(hass, connection, msg)) is None:
        return
    plan = msg["plan"]
    if not isinstance(plan.get("levels"), list):
        connection.send_error(msg["id"], "invalid_plan", "A plan needs levels")
        return
    if len(json.dumps(plan)) > MAX_PLAN_BYTES:
        connection.send_error(msg["id"], "too_large", "The plan is too large")
        return
    data["plan"] = plan
    await data["plans"].async_save(plan)
    async_dispatcher_send(hass, SIGNAL_UPDATED)
    connection.send_result(msg["id"])


@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): "home_in_motion/image/get", vol.Required("level"): str}
)
@callback
def ws_image_get(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the background picture of a level (editor only)."""
    if (data := _data(hass, connection, msg)) is not None:
        connection.send_result(
            msg["id"], {"image": data["image_data"].get(msg["level"])}
        )


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "home_in_motion/image/save",
        vol.Required("level"): vol.All(str, vol.Length(max=64)),
        vol.Required("image"): vol.Any(None, str),
    }
)
@websocket_api.async_response
async def ws_image_save(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Store or delete the background picture of a level."""
    if (data := _data(hass, connection, msg)) is None:
        return
    image = msg["image"]
    if image is None:
        data["image_data"].pop(msg["level"], None)
    elif not image.startswith(IMAGE_PREFIXES):
        connection.send_error(msg["id"], "invalid_image", "Not a supported picture")
        return
    elif len(image) > MAX_IMAGE_BYTES:
        connection.send_error(msg["id"], "too_large", "The picture is too large")
        return
    else:
        data["image_data"][msg["level"]] = image
    await data["images"].async_save(data["image_data"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command({vol.Required("type"): "home_in_motion/sky"})
@websocket_api.async_response
async def ws_sky(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return how clear the sky is, when the saved plan asks for it."""
    if (data := _data(hass, connection, msg)) is None:
        return
    # Nothing leaves the house until an administrator has turned this on.
    wanted = (data["plan"] or {}).get("satellite") is True
    clear = await data["sky"].async_clearness() if wanted else None
    connection.send_result(msg["id"], {"clear": clear})


@websocket_api.websocket_command({vol.Required("type"): "home_in_motion/subscribe"})
@callback
def ws_subscribe(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Tell open screens when the plan changes."""

    @callback
    def forward() -> None:
        connection.send_message(websocket_api.event_message(msg["id"], {}))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(
        hass, SIGNAL_UPDATED, forward
    )
    connection.send_result(msg["id"])

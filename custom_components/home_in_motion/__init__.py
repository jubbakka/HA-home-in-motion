"""Home in Motion: a living 3D model of your home."""

from __future__ import annotations

import json
from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from . import websocket
from .const import (
    DOMAIN,
    PANEL_URL,
    STATIC_URL,
    STORAGE_IMAGES,
    STORAGE_PLAN,
    STORAGE_VERSION,
)
from .sky import Sky

STATIC_KEY = f"{DOMAIN}_static"
HERE = Path(__file__).parent


def _version_on_disk() -> str:
    """Return the version of the installed files, which an update may have replaced since startup."""
    return json.loads((HERE / "manifest.json").read_text("utf-8"))["version"]


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Load the plan, then serve the panel and the dashboard card."""
    # The version is part of the path, so browsers never keep an old copy. Read from
    # disk each time: reloading the integration is enough to serve an updated frontend.
    version = await hass.async_add_executor_job(_version_on_disk)
    base = f"{STATIC_URL}/{version}"
    module_url = f"{base}/home-in-motion.js"

    plans: Store = Store(hass, STORAGE_VERSION, STORAGE_PLAN)
    images: Store = Store(hass, STORAGE_VERSION, STORAGE_IMAGES)
    hass.data[DOMAIN] = {
        "plans": plans,
        "images": images,
        "plan": await plans.async_load(),
        "image_data": await images.async_load() or {},
        "sky": Sky(hass),
    }

    # Paths and commands cannot be removed: add each one only once, whatever the reloads.
    if STATIC_KEY not in hass.data:
        websocket.async_register(hass)
        hass.data[STATIC_KEY] = set()
    if base not in hass.data[STATIC_KEY]:
        await hass.http.async_register_static_paths(
            [StaticPathConfig(base, str(HERE / "frontend"), cache_headers=True)]
        )
        hass.data[STATIC_KEY].add(base)

    # Makes custom:home-in-motion-card available on every dashboard.
    frontend.add_extra_js_url(hass, module_url)
    hass.data[DOMAIN]["module_url"] = module_url

    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL,
        webcomponent_name="home-in-motion-panel",
        sidebar_title="Home in Motion",
        sidebar_icon="mdi:home-city-outline",
        module_url=module_url,
        embed_iframe=False,
        require_admin=False,
    )
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Remove the panel. The plan stays on disk."""
    frontend.async_remove_panel(hass, PANEL_URL)
    frontend.remove_extra_js_url(hass, hass.data[DOMAIN]["module_url"])
    hass.data.pop(DOMAIN, None)
    return True


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Delete the stored plan when the integration is removed."""
    for key in (STORAGE_PLAN, STORAGE_IMAGES):
        await Store(hass, STORAGE_VERSION, key).async_remove()

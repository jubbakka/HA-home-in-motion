"""How clear the sky really is, measured by satellite (Open-Meteo)."""

from __future__ import annotations

import asyncio
from datetime import timedelta
import logging
import math
from statistics import median
from typing import Any

import aiohttp

from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.util import dt as dt_util

_LOGGER = logging.getLogger(__name__)

URL = "https://satellite-api.open-meteo.com/v1/archive"
REFRESH = timedelta(minutes=10)
# The satellite is 20 to 30 minutes late. Older than this says nothing about now.
MAX_AGE = timedelta(minutes=75)
# Top of the atmosphere, W/m2. Lower than this the sun is too low to judge.
SOLAR_CONSTANT = 1361
MIN_SINE = 0.1


def clearness(hourly: dict[str, Any], now: float) -> float | None:
    """Share of the light of a cloudless sky: 0 is dark grey, 1 is clear."""
    ratios = []
    for at, light, top in zip(
        hourly["time"],
        hourly["shortwave_radiation_instant"],
        hourly["terrestrial_radiation_instant"],
        strict=True,
    ):
        if light is None or top is None or not 0 <= now - at <= MAX_AGE.total_seconds():
            continue
        if (sine := top / SOLAR_CONSTANT) < MIN_SINE:
            continue
        # Haurwitz's clear sky model.
        ratios.append(light / (1098 * sine * math.exp(-0.057 / sine)))
    # The middle of three measures, so that a single cloud does not flip the view.
    return round(min(1.0, median(ratios[-3:])), 2) if ratios else None


class Sky:
    """Asks at most once every ten minutes, whatever the number of screens."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Start without a measure."""
        self._hass = hass
        self._lock = asyncio.Lock()
        self._next = dt_util.utcnow()
        self._hourly: dict[str, Any] | None = None

    async def async_clearness(self) -> float | None:
        """Return the clearness, or None at night and without a recent measure."""
        sun = self._hass.states.get("sun.sun")
        if sun is not None and sun.state == "below_horizon":
            return None
        async with self._lock:
            if (now := dt_util.utcnow()) >= self._next:
                self._next = now + REFRESH
                await self._async_fetch(now)
        if self._hourly is None:
            return None
        try:
            return clearness(self._hourly, now.timestamp())
        except (KeyError, TypeError, ValueError):
            return None

    async def _async_fetch(self, now) -> None:
        params = {
            # About a kilometre: enough for a satellite, and not the exact address.
            "latitude": f"{self._hass.config.latitude:.2f}",
            "longitude": f"{self._hass.config.longitude:.2f}",
            "hourly": "shortwave_radiation_instant,terrestrial_radiation_instant",
            "models": "satellite_radiation_seamless",
            "temporal_resolution": "native",
            "timeformat": "unixtime",
            "start_date": (now - timedelta(days=1)).date().isoformat(),
            "end_date": now.date().isoformat(),
        }
        try:
            async with async_get_clientsession(self._hass).get(
                URL, params=params, timeout=aiohttp.ClientTimeout(total=10)
            ) as response:
                response.raise_for_status()
                self._hourly = (await response.json())["hourly"]
        except (aiohttp.ClientError, TimeoutError, KeyError, TypeError, ValueError) as err:
            # The last measure stays until it is too old.
            _LOGGER.debug("No satellite measure: %s", err)

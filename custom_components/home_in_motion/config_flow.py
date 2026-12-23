"""Config flow for Home in Motion."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from .const import DOMAIN


class HomeInMotionConfigFlow(ConfigFlow, domain=DOMAIN):
    """One click: the plan itself is drawn in the panel."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Handle the only step."""
        if user_input is not None:
            return self.async_create_entry(title="Home in Motion", data={})
        return self.async_show_form(step_id="user")

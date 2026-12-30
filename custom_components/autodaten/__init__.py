from __future__ import annotations

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import DOMAIN, STORAGE_FILENAME
from .storage import AutoDatenStore
from .websocket_api import (
    async_register_autodaten_commands,
    async_unregister_autodaten_commands,
)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    database_path = hass.config.path(".storage", STORAGE_FILENAME)
    store = await hass.async_add_executor_job(AutoDatenStore, database_path)
    hass.data[DOMAIN] = store
    async_register_autodaten_commands(hass, store)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    async_unregister_autodaten_commands(hass)
    hass.data.pop(DOMAIN, None)
    return True

from __future__ import annotations

from typing import Any

try:
    import probatio
except ImportError:
    import voluptuous as probatio

from homeassistant.components.websocket_api import (
    ActiveConnection,
    async_register_command,
    async_response,
    websocket_command,
)
from homeassistant.core import HomeAssistant

from .const import DOMAIN
from .storage import AutoDatenStore

COMMANDS = (
    "autodaten/vehicles_list",
    "autodaten/vehicle_create",
    "autodaten/vehicle_update",
    "autodaten/vehicle_delete",
    "autodaten/records_list",
    "autodaten/record_create",
    "autodaten/record_update",
    "autodaten/record_delete",
    "autodaten/records_delete",
    "autodaten/export_csv",
)


def _send_error(
    connection: ActiveConnection, msg: dict[str, Any], err: Exception
) -> None:
    if isinstance(err, LookupError):
        code = "not_found"
    elif isinstance(err, ValueError):
        code = "invalid_data"
    else:
        code = "autodaten_error"
    connection.send_error(msg["id"], code, str(err))


@websocket_command(
    {
        probatio.Required("type"): "autodaten/vehicles_list",
    }
)
@async_response
async def websocket_vehicles_list(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store: AutoDatenStore = hass.data[DOMAIN]
    try:
        result = await hass.async_add_executor_job(store.list_vehicles)
        connection.send_result(msg["id"], result)
    except Exception as err:
        _send_error(connection, msg, err)


@websocket_command(
    {
        probatio.Required("type"): "autodaten/vehicle_create",
        probatio.Optional("purchase_date"): probatio.Any(None, str),
        probatio.Optional("sale_date"): probatio.Any(None, str),
        probatio.Optional("purchase_km"): probatio.Any(None, int, float),
        probatio.Optional("sale_km"): probatio.Any(None, int, float),
        probatio.Optional("license_plate"): probatio.Any(None, str),
        probatio.Optional("holder"): probatio.Any(None, str),
        probatio.Optional("manufacturer"): probatio.Any(None, str),
        probatio.Optional("model"): probatio.Any(None, str),
        probatio.Optional("model_year"): probatio.Any(None, int),
        probatio.Optional("fin"): probatio.Any(None, str),
        probatio.Optional("fuel"): probatio.Any(None, str),
        probatio.Optional("image"): probatio.Any(None, str),
        probatio.Optional("archived"): bool,
    }
)
@async_response
async def websocket_vehicle_create(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store: AutoDatenStore = hass.data[DOMAIN]
    try:
        result = await hass.async_add_executor_job(store.create_vehicle, msg)
        connection.send_result(msg["id"], result)
    except Exception as err:
        _send_error(connection, msg, err)


@websocket_command(
    {
        probatio.Required("type"): "autodaten/vehicle_update",
        probatio.Required("vehicle_id"): int,
        probatio.Optional("purchase_date"): probatio.Any(None, str),
        probatio.Optional("sale_date"): probatio.Any(None, str),
        probatio.Optional("purchase_km"): probatio.Any(None, int, float),
        probatio.Optional("sale_km"): probatio.Any(None, int, float),
        probatio.Optional("license_plate"): probatio.Any(None, str),
        probatio.Optional("holder"): probatio.Any(None, str),
        probatio.Optional("manufacturer"): probatio.Any(None, str),
        probatio.Optional("model"): probatio.Any(None, str),
        probatio.Optional("model_year"): probatio.Any(None, int),
        probatio.Optional("fin"): probatio.Any(None, str),
        probatio.Optional("fuel"): probatio.Any(None, str),
        probatio.Optional("image"): probatio.Any(None, str),
        probatio.Optional("archived"): bool,
    }
)
@async_response
async def websocket_vehicle_update(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store: AutoDatenStore = hass.data[DOMAIN]
    try:
        result = await hass.async_add_executor_job(
            store.update_vehicle, msg["vehicle_id"], msg
        )
        connection.send_result(msg["id"], result)
    except Exception as err:
        _send_error(connection, msg, err)


@websocket_command(
    {
        probatio.Required("type"): "autodaten/vehicle_delete",
        probatio.Required("vehicle_id"): int,
        probatio.Required("confirm"): bool,
        probatio.Optional("delete_records"): bool,
    }
)
@async_response
async def websocket_vehicle_delete(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store: AutoDatenStore = hass.data[DOMAIN]
    try:
        result = await hass.async_add_executor_job(
            store.delete_vehicle,
            msg["vehicle_id"],
            msg["confirm"],
            msg.get("delete_records", False),
        )
        connection.send_result(msg["id"], result)
    except Exception as err:
        _send_error(connection, msg, err)


@websocket_command(
    {
        probatio.Required("type"): "autodaten/records_list",
        probatio.Optional("vehicle_id"): probatio.Any(None, int),
        probatio.Optional("category"): probatio.Any(None, str),
        probatio.Optional("include_archived"): bool,
    }
)
@async_response
async def websocket_records_list(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store: AutoDatenStore = hass.data[DOMAIN]
    try:
        result = await hass.async_add_executor_job(
            store.list_records,
            msg.get("vehicle_id"),
            msg.get("category"),
            msg.get("include_archived", False),
        )
        connection.send_result(msg["id"], result)
    except Exception as err:
        _send_error(connection, msg, err)


@websocket_command(
    {
        probatio.Required("type"): "autodaten/record_create",
        probatio.Optional("vehicle_id"): probatio.Any(None, int),
        probatio.Optional("date"): probatio.Any(None, str),
        probatio.Optional("odometer"): probatio.Any(None, int, float),
        probatio.Optional("category"): probatio.Any(None, str),
        probatio.Optional("dealer"): probatio.Any(None, str),
        probatio.Optional("description"): probatio.Any(None, str),
        probatio.Optional("amount"): probatio.Any(None, int, float),
        probatio.Optional("liters"): probatio.Any(None, int, float),
        probatio.Optional("notes"): probatio.Any(None, str),
    }
)
@async_response
async def websocket_record_create(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store: AutoDatenStore = hass.data[DOMAIN]
    try:
        result = await hass.async_add_executor_job(store.create_record, msg)
        connection.send_result(msg["id"], result)
    except Exception as err:
        _send_error(connection, msg, err)


@websocket_command(
    {
        probatio.Required("type"): "autodaten/record_update",
        probatio.Required("record_id"): int,
        probatio.Optional("vehicle_id"): probatio.Any(None, int),
        probatio.Optional("date"): probatio.Any(None, str),
        probatio.Optional("odometer"): probatio.Any(None, int, float),
        probatio.Optional("category"): probatio.Any(None, str),
        probatio.Optional("dealer"): probatio.Any(None, str),
        probatio.Optional("description"): probatio.Any(None, str),
        probatio.Optional("amount"): probatio.Any(None, int, float),
        probatio.Optional("liters"): probatio.Any(None, int, float),
        probatio.Optional("notes"): probatio.Any(None, str),
    }
)
@async_response
async def websocket_record_update(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store: AutoDatenStore = hass.data[DOMAIN]
    try:
        result = await hass.async_add_executor_job(
            store.update_record, msg["record_id"], msg
        )
        connection.send_result(msg["id"], result)
    except Exception as err:
        _send_error(connection, msg, err)


@websocket_command(
    {
        probatio.Required("type"): "autodaten/record_delete",
        probatio.Required("record_id"): int,
        probatio.Required("confirm"): bool,
    }
)
@async_response
async def websocket_record_delete(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store: AutoDatenStore = hass.data[DOMAIN]
    try:
        result = await hass.async_add_executor_job(
            store.delete_record, msg["record_id"], msg["confirm"]
        )
        connection.send_result(msg["id"], result)
    except Exception as err:
        _send_error(connection, msg, err)


@websocket_command(
    {
        probatio.Required("type"): "autodaten/records_delete",
        probatio.Required("record_ids"): [int],
        probatio.Required("confirm"): bool,
    }
)
@async_response
async def websocket_records_delete(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store: AutoDatenStore = hass.data[DOMAIN]
    try:
        result = await hass.async_add_executor_job(
            store.delete_records, msg["record_ids"], msg["confirm"]
        )
        connection.send_result(msg["id"], result)
    except Exception as err:
        _send_error(connection, msg, err)


@websocket_command(
    {
        probatio.Required("type"): "autodaten/export_csv",
        probatio.Optional("vehicle_id"): probatio.Any(None, int),
        probatio.Optional("category"): probatio.Any(None, str),
        probatio.Optional("include_archived"): bool,
    }
)
@async_response
async def websocket_export_csv(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store: AutoDatenStore = hass.data[DOMAIN]
    try:
        content = await hass.async_add_executor_job(
            store.export_csv,
            msg.get("vehicle_id"),
            msg.get("category"),
            msg.get("include_archived", False),
        )
        connection.send_result(
            msg["id"],
            {
                "filename": "autodaten_export.csv",
                "content_type": "text/csv; charset=utf-8",
                "content": content,
            },
        )
    except Exception as err:
        _send_error(connection, msg, err)


def async_register_autodaten_commands(
    hass: HomeAssistant, store: AutoDatenStore
) -> None:
    hass.data[DOMAIN] = store
    for handler in (
        websocket_vehicles_list,
        websocket_vehicle_create,
        websocket_vehicle_update,
        websocket_vehicle_delete,
        websocket_records_list,
        websocket_record_create,
        websocket_record_update,
        websocket_record_delete,
        websocket_records_delete,
        websocket_export_csv,
    ):
        async_register_command(hass, handler)


def async_unregister_autodaten_commands(hass: HomeAssistant) -> None:
    handlers = hass.data.get("websocket_api", {})
    for command in COMMANDS:
        handlers.pop(command, None)

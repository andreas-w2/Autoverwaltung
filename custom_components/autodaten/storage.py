from __future__ import annotations

import csv
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import date, datetime, timezone
import io
import math
from pathlib import Path
import sqlite3
from typing import Any

CATEGORIES = (
    "Kauf",
    "Verkauf",
    "Wartung",
    "Tanken",
    "Versicherung",
    "Steuer",
    "Reparatur",
    "TÜV",
    "Zubehör",
    "Sonstiges",
)

VEHICLE_TEXT_FIELDS = (
    "license_plate",
    "holder",
    "manufacturer",
    "model",
    "fin",
    "fuel",
    "image",
)
VEHICLE_DATE_FIELDS = ("purchase_date", "sale_date")
VEHICLE_NUMBER_FIELDS = ("purchase_km", "sale_km")
VEHICLE_INTEGER_FIELDS = ("model_year",)
RECORD_TEXT_FIELDS = ("dealer", "description", "notes")
RECORD_NUMBER_FIELDS = ("odometer", "amount", "liters")


class AutoDatenStore:
    def __init__(self, database_path: str | Path) -> None:
        self.database_path = Path(database_path)
        self.database_path.parent.mkdir(parents=True, exist_ok=True)
        self.initialize()

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        connection = sqlite3.connect(self.database_path, timeout=5)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        connection.execute("PRAGMA busy_timeout = 5000")
        try:
            yield connection
            connection.commit()
        except Exception:
            connection.rollback()
            raise
        finally:
            connection.close()

    def initialize(self) -> None:
        category_list = ", ".join(f"'{category}'" for category in CATEGORIES)
        with self._connect() as connection:
            connection.executescript(
                f"""
                PRAGMA journal_mode = WAL;
                CREATE TABLE IF NOT EXISTS vehicles (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    purchase_date TEXT,
                    sale_date TEXT,
                    purchase_km REAL,
                    sale_km REAL,
                    license_plate TEXT,
                    holder TEXT,
                    manufacturer TEXT,
                    model TEXT,
                    model_year INTEGER,
                    fin TEXT,
                    fuel TEXT,
                    image TEXT,
                    archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1)),
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS records (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE RESTRICT,
                    date TEXT,
                    odometer REAL,
                    category TEXT CHECK (
                        category IS NULL OR category IN ({category_list})
                    ),
                    dealer TEXT,
                    description TEXT,
                    amount REAL,
                    liters REAL,
                    notes TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_autodaten_records_vehicle
                    ON records(vehicle_id);
                CREATE INDEX IF NOT EXISTS idx_autodaten_records_category
                    ON records(category);
                CREATE INDEX IF NOT EXISTS idx_autodaten_records_date
                    ON records(date);
                PRAGMA user_version = 3;
                """
            )
            columns = {
                row["name"]
                for row in connection.execute("PRAGMA table_info(records)")
            }
            if "liters" not in columns:
                connection.execute("ALTER TABLE records ADD COLUMN liters REAL")
            vehicle_columns = {
                row["name"]
                for row in connection.execute("PRAGMA table_info(vehicles)")
            }
            if "image" not in vehicle_columns:
                connection.execute("ALTER TABLE vehicles ADD COLUMN image TEXT")

    @staticmethod
    def _now() -> str:
        return datetime.now(timezone.utc).isoformat()

    @staticmethod
    def _text(value: Any, field: str) -> str | None:
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError(f"{field} must be a string")
        value = value.strip()
        return value or None

    @staticmethod
    def _date(value: Any, field: str) -> str | None:
        value = AutoDatenStore._text(value, field)
        if value is None:
            return None
        try:
            return date.fromisoformat(value).isoformat()
        except ValueError as err:
            raise ValueError(f"{field} must use YYYY-MM-DD") from err

    @staticmethod
    def _number(value: Any, field: str) -> float | None:
        if value is None or (isinstance(value, str) and not value.strip()):
            return None
        if isinstance(value, bool):
            raise ValueError(f"{field} must be a number")
        try:
            number = float(value)
        except (TypeError, ValueError) as err:
            raise ValueError(f"{field} must be a number") from err
        if not math.isfinite(number):
            raise ValueError(f"{field} must be finite")
        return number

    @staticmethod
    def _integer(value: Any, field: str) -> int | None:
        if value is None or (isinstance(value, str) and not value.strip()):
            return None
        if isinstance(value, bool):
            raise ValueError(f"{field} must be an integer")
        if isinstance(value, float) and not value.is_integer():
            raise ValueError(f"{field} must be an integer")
        try:
            return int(value)
        except (TypeError, ValueError) as err:
            raise ValueError(f"{field} must be an integer") from err

    @staticmethod
    def _identifier(value: Any, field: str = "id") -> int | None:
        identifier = AutoDatenStore._integer(value, field)
        if identifier is not None and identifier <= 0:
            raise ValueError(f"{field} must be positive")
        return identifier

    @staticmethod
    def _category(value: Any) -> str | None:
        category = AutoDatenStore._text(value, "category")
        if category is not None and category not in CATEGORIES:
            raise ValueError("invalid category")
        return category

    @staticmethod
    def _archived(value: Any) -> bool:
        if value is None:
            return False
        if isinstance(value, bool):
            return value
        if value in (0, 1):
            return bool(value)
        raise ValueError("archived must be a boolean")

    def _vehicle_values(self, data: dict[str, Any], creating: bool) -> dict[str, Any]:
        values: dict[str, Any] = {}
        for field in VEHICLE_TEXT_FIELDS:
            if creating or field in data:
                values[field] = self._text(data.get(field), field)
        for field in VEHICLE_DATE_FIELDS:
            if creating or field in data:
                values[field] = self._date(data.get(field), field)
        for field in VEHICLE_NUMBER_FIELDS:
            if creating or field in data:
                values[field] = self._number(data.get(field), field)
        for field in VEHICLE_INTEGER_FIELDS:
            if creating or field in data:
                values[field] = self._integer(data.get(field), field)
        if creating or "archived" in data:
            values["archived"] = int(self._archived(data.get("archived")))
        return values

    def _record_values(
        self, data: dict[str, Any], partial: bool = False
    ) -> dict[str, Any]:
        values: dict[str, Any] = {}

        def include(field: str) -> bool:
            return not partial or field in data

        if include("vehicle_id"):
            values["vehicle_id"] = self._identifier(
                data.get("vehicle_id"), "vehicle_id"
            )
        if include("date"):
            values["date"] = self._date(data.get("date"), "date")
        if include("odometer"):
            values["odometer"] = self._number(data.get("odometer"), "odometer")
        if include("category"):
            values["category"] = self._category(data.get("category"))
        for field in RECORD_TEXT_FIELDS:
            if include(field):
                values[field] = self._text(data.get(field), field)
        for field in RECORD_NUMBER_FIELDS:
            if include(field):
                values[field] = self._number(data.get(field), field)
        return values

    @staticmethod
    def _vehicle_dict(row: sqlite3.Row) -> dict[str, Any]:
        item = dict(row)
        item["archived"] = bool(item["archived"])
        return item

    @staticmethod
    def _vehicle_label(row: sqlite3.Row) -> str:
        if row["vehicle_id"] is None:
            return ""
        if row["license_plate"]:
            return row["license_plate"]
        label = " ".join(
            part
            for part in (row["manufacturer"], row["model"])
            if part
        ).strip()
        return label or f"#{row['vehicle_id']}"

    def _record_dict(self, row: sqlite3.Row) -> dict[str, Any]:
        item = {
            key: row[key]
            for key in (
                "id",
                "vehicle_id",
                "date",
                "odometer",
                "category",
                "dealer",
                "description",
                "amount",
                "liters",
                "notes",
                "created_at",
                "updated_at",
            )
        }
        item["liter_price"] = (
            item["amount"] / item["liters"]
            if item["amount"] is not None
            and item["liters"] is not None
            and item["liters"] > 0
            else None
        )
        item["vehicle_label"] = self._vehicle_label(row)
        item["vehicle_archived"] = (
            bool(row["vehicle_archived"]) if row["vehicle_id"] is not None else False
        )
        return item

    def _get_vehicle(
        self, connection: sqlite3.Connection, vehicle_id: int
    ) -> sqlite3.Row:
        row = connection.execute(
            "SELECT * FROM vehicles WHERE id = ?", (vehicle_id,)
        ).fetchone()
        if row is None:
            raise LookupError("vehicle_not_found")
        return row

    def _get_record(
        self, connection: sqlite3.Connection, record_id: int
    ) -> sqlite3.Row:
        row = connection.execute(
            """
            SELECT r.*, v.license_plate, v.manufacturer, v.model,
                   v.archived AS vehicle_archived
            FROM records r
            LEFT JOIN vehicles v ON v.id = r.vehicle_id
            WHERE r.id = ?
            """,
            (record_id,),
        ).fetchone()
        if row is None:
            raise LookupError("record_not_found")
        return row

    def list_vehicles(self) -> list[dict[str, Any]]:
        with self._connect() as connection:
            rows = connection.execute(
                """
                SELECT v.*, COUNT(r.id) AS record_count
                FROM vehicles v
                LEFT JOIN records r ON r.vehicle_id = v.id
                GROUP BY v.id
                ORDER BY v.archived, v.license_plate COLLATE NOCASE,
                         v.manufacturer COLLATE NOCASE, v.model COLLATE NOCASE, v.id
                """
            ).fetchall()
            return [self._vehicle_dict(row) for row in rows]

    def create_vehicle(self, data: dict[str, Any]) -> dict[str, Any]:
        values = self._vehicle_values(data, creating=True)
        now = self._now()
        with self._connect() as connection:
            cursor = connection.execute(
                """
                INSERT INTO vehicles (
                    purchase_date, sale_date, purchase_km, sale_km,
                    license_plate, holder, manufacturer, model, model_year,
                    fin, fuel, image, archived, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    values["purchase_date"],
                    values["sale_date"],
                    values["purchase_km"],
                    values["sale_km"],
                    values["license_plate"],
                    values["holder"],
                    values["manufacturer"],
                    values["model"],
                    values["model_year"],
                    values["fin"],
                    values["fuel"],
                    values["image"],
                    values["archived"],
                    now,
                    now,
                ),
            )
            return self._vehicle_dict(
                self._get_vehicle(connection, cursor.lastrowid)
            )

    def update_vehicle(
        self, vehicle_id: int, data: dict[str, Any]
    ) -> dict[str, Any]:
        vehicle_id = self._identifier(vehicle_id, "vehicle_id")
        values = self._vehicle_values(data, creating=False)
        with self._connect() as connection:
            self._get_vehicle(connection, vehicle_id)
            if values:
                values["updated_at"] = self._now()
                assignments = ", ".join(f"{field} = ?" for field in values)
                connection.execute(
                    f"UPDATE vehicles SET {assignments} WHERE id = ?",
                    (*values.values(), vehicle_id),
                )
            return self._vehicle_dict(self._get_vehicle(connection, vehicle_id))

    def delete_vehicle(
        self, vehicle_id: int, confirm: bool = False, delete_records: bool = False
    ) -> dict[str, Any]:
        if confirm is not True:
            raise ValueError("confirmation_required")
        vehicle_id = self._identifier(vehicle_id, "vehicle_id")
        with self._connect() as connection:
            self._get_vehicle(connection, vehicle_id)
            record_count = connection.execute(
                "SELECT COUNT(*) FROM records WHERE vehicle_id = ?", (vehicle_id,)
            ).fetchone()[0]
            if delete_records:
                connection.execute("DELETE FROM records WHERE vehicle_id = ?", (vehicle_id,))
                connection.execute("DELETE FROM vehicles WHERE id = ?", (vehicle_id,))
                return {
                    "id": vehicle_id,
                    "action": "deleted_with_records",
                    "record_count": record_count,
                }
            if record_count:
                connection.execute(
                    "UPDATE vehicles SET archived = 1, updated_at = ? WHERE id = ?",
                    (self._now(), vehicle_id),
                )
                return {"id": vehicle_id, "action": "archived"}
            connection.execute("DELETE FROM vehicles WHERE id = ?", (vehicle_id,))
            return {"id": vehicle_id, "action": "deleted"}

    def list_records(
        self, vehicle_id: Any = None, category: Any = None, include_archived: bool = False
    ) -> list[dict[str, Any]]:
        include_archived = self._archived(include_archived)
        where: list[str] = []
        parameters: list[Any] = []
        if vehicle_id is not None:
            normalized_id = self._identifier(vehicle_id, "vehicle_id")
            if normalized_id is not None:
                where.append("r.vehicle_id = ?")
                parameters.append(normalized_id)
        if category is not None:
            normalized_category = self._category(category)
            if normalized_category is not None:
                where.append("r.category = ?")
                parameters.append(normalized_category)
        if not include_archived:
            where.append("(r.vehicle_id IS NULL OR v.archived = 0)")
        query = """
            SELECT r.*, v.license_plate, v.manufacturer, v.model,
                   v.archived AS vehicle_archived
            FROM records r
            LEFT JOIN vehicles v ON v.id = r.vehicle_id
        """
        if where:
            query += " WHERE " + " AND ".join(where)
        query += " ORDER BY r.date IS NULL, r.date DESC, r.id DESC"
        with self._connect() as connection:
            rows = connection.execute(query, parameters).fetchall()
            return [self._record_dict(row) for row in rows]

    def create_record(self, data: dict[str, Any]) -> dict[str, Any]:
        values = self._record_values(data)
        now = self._now()
        with self._connect() as connection:
            if values["vehicle_id"] is not None:
                self._get_vehicle(connection, values["vehicle_id"])
            cursor = connection.execute(
                """
                INSERT INTO records (
                    vehicle_id, date, odometer, category, dealer,
                    description, amount, liters, notes, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    values["vehicle_id"],
                    values["date"],
                    values["odometer"],
                    values["category"],
                    values["dealer"],
                    values["description"],
                    values["amount"],
                    values["liters"],
                    values["notes"],
                    now,
                    now,
                ),
            )
            return self._record_dict(self._get_record(connection, cursor.lastrowid))

    def update_record(
        self, record_id: int, data: dict[str, Any]
    ) -> dict[str, Any]:
        record_id = self._identifier(record_id, "record_id")
        values = self._record_values(data, partial=True)
        with self._connect() as connection:
            self._get_record(connection, record_id)
            if values.get("vehicle_id") is not None:
                self._get_vehicle(connection, values["vehicle_id"])
            if values:
                values["updated_at"] = self._now()
                assignments = ", ".join(f"{field} = ?" for field in values)
                connection.execute(
                    f"UPDATE records SET {assignments} WHERE id = ?",
                    (*values.values(), record_id),
                )
            return self._record_dict(self._get_record(connection, record_id))

    def delete_record(self, record_id: int, confirm: bool = False) -> dict[str, Any]:
        if confirm is not True:
            raise ValueError("confirmation_required")
        record_id = self._identifier(record_id, "record_id")
        with self._connect() as connection:
            self._get_record(connection, record_id)
            connection.execute("DELETE FROM records WHERE id = ?", (record_id,))
            return {"id": record_id, "action": "deleted"}

    def delete_records(
        self, record_ids: list[Any] | tuple[Any, ...], confirm: bool = False
    ) -> dict[str, Any]:
        if confirm is not True:
            raise ValueError("confirmation_required")
        if not isinstance(record_ids, (list, tuple)) or not record_ids:
            raise ValueError("record_ids_required")
        normalized_ids: list[int] = []
        for record_id in record_ids:
            identifier = self._identifier(record_id, "record_id")
            if identifier is None:
                raise ValueError("record_id_required")
            if identifier not in normalized_ids:
                normalized_ids.append(identifier)
        placeholders = ", ".join(["?"] * len(normalized_ids))
        with self._connect() as connection:
            rows = connection.execute(
                f"SELECT id FROM records WHERE id IN ({placeholders})",
                normalized_ids,
            ).fetchall()
            if len(rows) != len(normalized_ids):
                raise LookupError("record_not_found")
            connection.execute(
                f"DELETE FROM records WHERE id IN ({placeholders})",
                normalized_ids,
            )
            return {
                "action": "deleted",
                "record_count": len(normalized_ids),
                "ids": normalized_ids,
            }

    def export_csv(
        self, vehicle_id: Any = None, category: Any = None, include_archived: bool = False
    ) -> str:
        records = self.list_records(
            vehicle_id=vehicle_id,
            category=category,
            include_archived=include_archived,
        )
        output = io.StringIO()
        writer = csv.writer(output, lineterminator="\r\n")
        writer.writerow(
            [
                "Fahrzeug",
                "Datum",
                "KM-Stand",
                "Kategorie",
                "Händler",
                "Vorgang",
                "Betrag (EUR)",
                "Liter",
                "Literpreis (EUR)",
                "Zusatzinfo",
            ]
        )
        for record in records:
            writer.writerow(
                [
                    record["vehicle_label"],
                    record["date"],
                    record["odometer"],
                    record["category"],
                    record["dealer"],
                    record["description"],
                    record["amount"],
                    record["liters"],
                    record["liter_price"],
                    record["notes"],
                ]
            )
        return "\ufeff" + output.getvalue()

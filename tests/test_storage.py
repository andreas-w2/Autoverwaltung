from __future__ import annotations

import importlib.util
import sqlite3
from pathlib import Path
import tempfile
import unittest


STORAGE_PATH = (
    Path(__file__).parents[1]
    / "custom_components"
    / "autodaten"
    / "storage.py"
)
SPEC = importlib.util.spec_from_file_location("autodaten_storage", STORAGE_PATH)
STORAGE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(STORAGE)


class AutoDatenStoreTest(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_directory = tempfile.TemporaryDirectory()
        self.database_path = Path(self.temp_directory.name) / "autodaten.sqlite3"
        self.store = STORAGE.AutoDatenStore(self.database_path)

    def tearDown(self) -> None:
        self.temp_directory.cleanup()

    def test_vehicle_crud_and_optional_fields(self) -> None:
        empty = self.store.create_vehicle({})
        self.assertIsNone(empty["license_plate"])
        self.assertFalse(empty["archived"])

        vehicle = self.store.create_vehicle(
            {
                "purchase_date": "2024-01-02",
                "purchase_km": 1000,
                "license_plate": "TEST-123",
                "manufacturer": "Beispiel",
                "model": "Kombi",
                "model_year": 2020,
            }
        )
        self.assertEqual(vehicle["purchase_km"], 1000)
        self.assertEqual(vehicle["model_year"], 2020)

        updated = self.store.update_vehicle(
            vehicle["id"], {"holder": "Max Mustermann", "sale_km": 2500.5}
        )
        self.assertEqual(updated["holder"], "Max Mustermann")
        self.assertEqual(updated["manufacturer"], "Beispiel")
        self.assertEqual(updated["sale_km"], 2500.5)
        self.assertEqual(len(self.store.list_vehicles()), 2)

    def test_records_filters_and_csv(self) -> None:
        first = self.store.create_vehicle({"license_plate": "ERST-1"})
        second = self.store.create_vehicle({"license_plate": "ZWEIT-2"})
        self.store.create_record(
            {
                "vehicle_id": first["id"],
                "date": "2025-01-03",
                "odometer": 1234.5,
                "category": "Wartung",
                "dealer": "Werkstatt",
                "description": "Ölwechsel",
                "amount": 99.90,
                "notes": "inkl. Filter",
            }
        )
        self.store.create_record(
            {
                "vehicle_id": second["id"],
                "date": "2025-02-04",
                "category": "Tanken",
                "description": "Super",
            }
        )
        self.store.create_record({"description": "Ohne Fahrzeug"})

        self.assertEqual(len(self.store.list_records()), 3)
        self.assertEqual(
            len(self.store.list_records(vehicle_id=first["id"])), 1
        )
        self.assertEqual(
            len(self.store.list_records(category="Tanken")), 1
        )
        self.assertEqual(
            len(
                self.store.list_records(
                    vehicle_id=first["id"], category="Wartung"
                )
            ),
            1,
        )
        self.assertEqual(self.store.list_records(category="Steuer"), [])

        csv_content = self.store.export_csv(vehicle_id=first["id"])
        self.assertTrue(csv_content.startswith("\ufeff"))
        self.assertIn("Fahrzeug,Datum,KM-Stand,Kategorie,Händler,Vorgang,Betrag (EUR),Liter,Literpreis (EUR),Zusatzinfo", csv_content)
        self.assertIn("ERST-1", csv_content)
        self.assertIn("Ölwechsel", csv_content)
        self.assertNotIn("ZWEIT-2", csv_content)
        self.assertNotIn("Ohne Fahrzeug", csv_content)

    def test_delete_requires_confirmation_and_archives(self) -> None:
        vehicle = self.store.create_vehicle({"license_plate": "TEST-123"})
        with self.assertRaises(ValueError):
            self.store.delete_vehicle(vehicle["id"], confirm=False)

        self.store.create_record(
            {"vehicle_id": vehicle["id"], "category": "Wartung"}
        )
        result = self.store.delete_vehicle(vehicle["id"], confirm=True)
        self.assertEqual(result["action"], "archived")
        archived = next(
            item for item in self.store.list_vehicles() if item["id"] == vehicle["id"]
        )
        self.assertTrue(archived["archived"])
        self.assertEqual(len(self.store.list_records()), 0)
        self.assertEqual(len(self.store.list_records(include_archived=True)), 1)
        self.assertNotIn("TEST-123", self.store.export_csv())
        self.assertIn("TEST-123", self.store.export_csv(include_archived=True))

        empty = self.store.create_vehicle({})
        result = self.store.delete_vehicle(empty["id"], confirm=True)
        self.assertEqual(result["action"], "deleted")
        self.assertNotIn(
            empty["id"], [item["id"] for item in self.store.list_vehicles()]
        )

    def test_archived_records_are_hidden_by_default(self) -> None:
        active = self.store.create_vehicle({"license_plate": "AKTIV-1"})
        archived = self.store.create_vehicle({"license_plate": "ARCHIV-1"})
        self.store.create_record(
            {"vehicle_id": active["id"], "description": "Aktiver Vorgang"}
        )
        self.store.create_record(
            {"vehicle_id": archived["id"], "description": "Archivierter Vorgang"}
        )
        self.store.delete_vehicle(archived["id"], confirm=True)

        visible = self.store.list_records()
        self.assertEqual([record["description"] for record in visible], ["Aktiver Vorgang"])
        self.assertEqual(len(self.store.list_records(include_archived=True)), 2)
        self.assertNotIn("Archivierter Vorgang", self.store.export_csv())
        self.assertIn("Archivierter Vorgang", self.store.export_csv(include_archived=True))

    def test_liters_migration(self) -> None:
        database_path = Path(self.temp_directory.name) / "legacy.sqlite3"
        connection = sqlite3.connect(database_path)
        connection.execute(
            """
            CREATE TABLE records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                vehicle_id INTEGER,
                date TEXT,
                odometer REAL,
                category TEXT,
                dealer TEXT,
                description TEXT,
                amount REAL,
                notes TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        connection.close()

        store = STORAGE.AutoDatenStore(database_path)
        record = store.create_record({"amount": 90, "liters": 45})
        self.assertEqual(record["liter_price"], 2)

    def test_liters_and_liter_price(self) -> None:
        record = self.store.create_record({"amount": 80, "liters": 40})
        self.assertEqual(record["liters"], 40)
        self.assertEqual(record["liter_price"], 2)

        without_liters = self.store.create_record({"amount": 80})
        self.assertIsNone(without_liters["liter_price"])
        zero_liters = self.store.create_record({"amount": 80, "liters": 0})
        self.assertIsNone(zero_liters["liter_price"])

        csv_content = self.store.export_csv()
        self.assertIn("Liter,Literpreis (EUR)", csv_content)
        self.assertIn("40.0,2.0", csv_content)

    def test_vehicle_image_and_delete_with_records(self) -> None:
        vehicle = self.store.create_vehicle(
            {"license_plate": "BILD-1", "image": "https://example.com/car.jpg"}
        )
        self.assertEqual(vehicle["image"], "https://example.com/car.jpg")
        updated = self.store.update_vehicle(
            vehicle["id"], {"image": "data:image/png;base64,AA=="}
        )
        self.assertEqual(updated["image"], "data:image/png;base64,AA==")
        self.store.create_record({"vehicle_id": vehicle["id"], "description": "Fahrt"})

        result = self.store.delete_vehicle(
            vehicle["id"], confirm=True, delete_records=True
        )
        self.assertEqual(result["action"], "deleted_with_records")
        self.assertEqual(result["record_count"], 1)
        self.assertNotIn(
            vehicle["id"], [item["id"] for item in self.store.list_vehicles()]
        )
        self.assertEqual(self.store.list_records(include_archived=True), [])

    def test_bulk_delete_records(self) -> None:
        first = self.store.create_record({"description": "Erster"})
        second = self.store.create_record({"description": "Zweiter"})
        remaining = self.store.create_record({"description": "Verbleibend"})

        with self.assertRaises(ValueError):
            self.store.delete_records([first["id"], second["id"]], confirm=False)
        with self.assertRaises(ValueError):
            self.store.delete_records([], confirm=True)

        result = self.store.delete_records(
            [first["id"], second["id"], first["id"]], confirm=True
        )
        self.assertEqual(result["action"], "deleted")
        self.assertEqual(result["record_count"], 2)
        self.assertEqual(result["ids"], [first["id"], second["id"]])
        self.assertEqual(
            [record["id"] for record in self.store.list_records(include_archived=True)],
            [remaining["id"]],
        )

    def test_bulk_delete_is_atomic(self) -> None:
        existing = self.store.create_record({"description": "Erhalten"})
        with self.assertRaises(LookupError):
            self.store.delete_records([existing["id"], 9999], confirm=True)
        self.assertEqual(
            [record["id"] for record in self.store.list_records(include_archived=True)],
            [existing["id"]],
        )

    def test_record_update_and_delete(self) -> None:
        vehicle = self.store.create_vehicle({"license_plate": "TEST-123"})
        record = self.store.create_record(
            {
                "vehicle_id": vehicle["id"],
                "date": "2025-01-03",
                "description": "Alt",
                "amount": 100,
                "liters": 50,
            }
        )
        updated = self.store.update_record(
            record["id"], {"description": "Neu", "amount": 120, "liters": 40}
        )
        self.assertEqual(updated["description"], "Neu")
        self.assertEqual(updated["amount"], 120)
        self.assertEqual(updated["liter_price"], 3)
        self.assertEqual(updated["date"], "2025-01-03")

        updated = self.store.update_record(record["id"], {"notes": "Notiz"})
        self.assertEqual(updated["notes"], "Notiz")
        self.assertEqual(updated["description"], "Neu")
        self.assertEqual(updated["amount"], 120)

        with self.assertRaises(ValueError):
            self.store.delete_record(record["id"], confirm=False)
        result = self.store.delete_record(record["id"], confirm=True)
        self.assertEqual(result["action"], "deleted")
        self.assertEqual(self.store.list_records(include_archived=True), [])
        with self.assertRaises(LookupError):
            self.store.update_record(record["id"], {"description": "Fehlt"})

    def test_validation_and_persistence(self) -> None:
        vehicle = self.store.create_vehicle({"license_plate": "TEST-123"})
        with self.assertRaises(ValueError):
            self.store.create_vehicle({"purchase_date": "02.01.2024"})
        with self.assertRaises(ValueError):
            self.store.create_record({"category": "Unbekannt"})
        with self.assertRaises(ValueError):
            self.store.create_record({"odometer": "nicht eine Zahl"})
        with self.assertRaises(LookupError):
            self.store.create_record({"vehicle_id": 9999})

        self.store.create_record(
            {"vehicle_id": vehicle["id"], "date": "2025-01-03"}
        )
        reopened = STORAGE.AutoDatenStore(self.database_path)
        self.assertEqual(len(reopened.list_vehicles()), 1)
        self.assertEqual(len(reopened.list_records()), 1)


if __name__ == "__main__":
    unittest.main()

from __future__ import annotations

import json
from pathlib import Path
import struct
import unittest
from zipfile import ZipFile


ROOT = Path(__file__).parents[1]
INTEGRATION = ROOT / "custom_components" / "autodaten"


class RepositoryStructureTest(unittest.TestCase):
    def test_hacs_and_manifest_metadata(self) -> None:
        hacs = json.loads((ROOT / "hacs.json").read_text(encoding="utf-8"))
        manifest = json.loads((INTEGRATION / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(hacs["name"], "Autodaten")
        self.assertEqual(manifest["domain"], "autodaten")
        self.assertEqual(manifest["version"], "1.8.0")
        self.assertTrue(manifest["codeowners"])
        self.assertTrue(
            {"frontend", "http", "websocket_api"}.issubset(manifest["dependencies"])
        )

    def test_brand_assets_and_frontend_location(self) -> None:
        for filename, dimensions in (("icon.png", (256, 256)), ("icon@2x.png", (512, 512))):
            data = (INTEGRATION / "brand" / filename).read_bytes()
            self.assertEqual(data[:8], b"\x89PNG\r\n\x1a\n")
            self.assertEqual(struct.unpack(">II", data[16:24]), dimensions)
        for filename in (
            "autodaten-common.js",
            "autodaten-fahrzeuge-card.js",
            "autodaten-vorgangecard.js",
            "autodaten-statistik-card.js",
        ):
            self.assertTrue((INTEGRATION / "www" / filename).is_file())
        self.assertFalse((ROOT / "www").exists())
        init = (INTEGRATION / "__init__.py").read_text(encoding="utf-8")
        self.assertIn("async_register_static_paths", init)
        self.assertIn("add_extra_js_url", init)

    def test_frontend_currency_archived_and_full_width(self) -> None:
        common = (INTEGRATION / "www" / "autodaten-common.js").read_text(encoding="utf-8")
        vehicles = (INTEGRATION / "www" / "autodaten-fahrzeuge-card.js").read_text(encoding="utf-8")
        records = (INTEGRATION / "www" / "autodaten-vorgangecard.js").read_text(encoding="utf-8")
        self.assertIn('currency: "EUR"', common)
        self.assertIn('columns: "full"', common)
        self.assertIn("visibleVehicles", common)
        for card in (vehicles, records):
            self.assertIn("getGridOptions", card)
            self.assertIn("cardGridOptions", card)
            self.assertIn("show_archived", card)
        self.assertIn("formatCurrency(this._hass, record.amount)", records)
        self.assertIn("include_archived", common)
        self.assertIn("include_archived", records)
        websocket = (INTEGRATION / "websocket_api.py").read_text(encoding="utf-8")
        self.assertIn("include_archived", websocket)

    def test_card_configuration_and_vehicle_image(self) -> None:
        common = (INTEGRATION / "www" / "autodaten-common.js").read_text(encoding="utf-8")
        self.assertIn("applyCardConfig", common)
        self.assertIn("cardGridOptions", common)
        self.assertIn("background_color", common)
        self.assertIn("grid_columns", common)
        for filename in (
            "autodaten-fahrzeuge-card.js",
            "autodaten-vorgangecard.js",
            "autodaten-statistik-card.js",
        ):
            card = (INTEGRATION / "www" / filename).read_text(encoding="utf-8")
            self.assertIn("applyCardConfig", card)
            self.assertIn("cardGridOptions", card)
        vehicle_card = (INTEGRATION / "www" / "autodaten-fahrzeuge-card.js").read_text(encoding="utf-8")
        self.assertIn("image_upload", vehicle_card)
        self.assertIn("delete_records", vehicle_card)
        websocket = (INTEGRATION / "websocket_api.py").read_text(encoding="utf-8")
        self.assertIn("image", websocket)
        self.assertIn("delete_records", websocket)

    def test_record_admin_features(self) -> None:
        card = (INTEGRATION / "www" / "autodaten-vorgangecard.js").read_text(encoding="utf-8")
        websocket = (INTEGRATION / "websocket_api.py").read_text(encoding="utf-8")
        self.assertIn("_sortedRecords", card)
        self.assertIn("data-sort", card)
        self.assertIn("data-record-action", card)
        self.assertIn("pencilIcon", card)
        self.assertIn("trashIcon", card)
        self.assertIn("autodaten/record_update", websocket)
        self.assertIn("autodaten/record_delete", websocket)

    def test_record_bulk_and_copy_features(self) -> None:
        card = (INTEGRATION / "www" / "autodaten-vorgangecard.js").read_text(encoding="utf-8")
        storage = (INTEGRATION / "storage.py").read_text(encoding="utf-8")
        websocket = (INTEGRATION / "websocket_api.py").read_text(encoding="utf-8")
        self.assertIn("copyIcon", card)
        self.assertIn('data-record-action="copy"', card)
        self.assertIn("_copyRecord", card)
        self.assertIn("data-record-select", card)
        self.assertIn("autodaten-select-all", card)
        self.assertIn("_deleteSelected", card)
        self.assertIn("def delete_records", storage)
        self.assertIn("autodaten/records_delete", websocket)
        self.assertIn("record_ids", websocket)

    def test_liters_field_is_integrated(self) -> None:
        storage = (INTEGRATION / "storage.py").read_text(encoding="utf-8")
        websocket = (INTEGRATION / "websocket_api.py").read_text(encoding="utf-8")
        card = (INTEGRATION / "www" / "autodaten-vorgangecard.js").read_text(encoding="utf-8")
        self.assertIn("liters", storage)
        self.assertIn("liter_price", storage)
        self.assertIn("liters", websocket)
        self.assertIn("liters", card)
        self.assertIn("liter_price", card)

    def test_statistics_card_is_registered(self) -> None:
        init = (INTEGRATION / "__init__.py").read_text(encoding="utf-8")
        card = (INTEGRATION / "www" / "autodaten-statistik-card.js").read_text(encoding="utf-8")
        self.assertIn("autodaten-statistik-card.js", init)
        self.assertIn("getGridOptions", card)
        self.assertIn("period_from", card)
        self.assertIn("period_to", card)
        self.assertIn("chart_bar", card)
        self.assertIn("chart_line", card)
        self.assertIn("chart_pie", card)
        self.assertIn('translatedTitle === "statistics_title" ? "Statistiken"', card)

    def test_zip_contains_installable_integration(self) -> None:
        with ZipFile(ROOT / "dist" / "autodaten.zip") as archive:
            self.assertIsNone(archive.testzip())
            names = archive.namelist()
            self.assertIn("custom_components/autodaten/manifest.json", names)
            self.assertIn("custom_components/autodaten/brand/icon.png", names)
            self.assertIn("custom_components/autodaten/www/autodaten-common.js", names)
            self.assertIn("custom_components/autodaten/www/autodaten-statistik-card.js", names)
            self.assertFalse(any(name.startswith("www/") for name in names))
            self.assertFalse(any(name.endswith("strings.json") for name in names))


if __name__ == "__main__":
    unittest.main()

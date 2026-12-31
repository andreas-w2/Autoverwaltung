# Autodaten

Autodaten ist eine HomeAssistant-Integration zur Verwaltung mehrerer Kraftfahrzeuge und ihrer Vorgänge. Die Daten werden lokal in SQLite gespeichert und nicht automatisch gelöscht.

Die **[Anleitung für die Cards](docs/cards.md)** beschreibt Titel, Hintergrundfarbe, Kartenbreite, Fahrzeugbilder und alle Kartefunktionen.

## Enthaltene Funktionen

- Verwaltung mehrerer Fahrzeuge mit allen genannten optionalen Fahrzeugdaten
- Fahrzeug-Dropdown, Anlegen, Bearbeiten, Löschen und Archivieren
- Sicherheitsabfrage vor dem Löschen
- Archivierung statt Löschung, wenn ein Fahrzeug bereits Vorgänge hat
- Erfassung, Bearbeitung, Sortierung und Löschen von Datum, KM-Stand, Kategorie, Händler, Vorgang, Betrag, Liter und Zusatzinfo
- Datumsvorebelegung mit dem aktuellen lokalen Tag, ohne die Änderung zu verhindern
- Filter nach Fahrzeug und Kategorie
- Sortierung nach allen Einzelspalten und Bearbeiten/Löschen über Stift- und Papierkorbsymbole
- Mehrfachauswahl mit „alle markieren“ und bestätigtem Stapel-Löschen
- Kopiersymbol, das einen Vorgang für einen neuen Eintrag in das Formular lädt
- CSV-Download mit denselben Filtern
- Deutsch und Englisch; die Übersetzungen sind für weitere Sprachen vorbereitet
- Alle Fachfelder sind optional
- Beträge werden als Euro-Währung angezeigt
- Optionales Liter-Feld mit automatischer Berechnung des Literpreises als `Betrag / Liter`
- Archivierte Fahrzeuge und ihre Vorgänge werden nur nach ausdrücklich aktiviertem Schalter angezeigt
- Alle drei Cards mit konfigurierbarem Titel, Hintergrundfarbe und Kartenbreite
- Optionale Fahrzeugbilder per URL oder Upload
- Optionales endgültiges Löschen von Fahrzeugen einschließlich zugehöriger Vorgänge mit Sicherheitsabfrage
- Statistik-Card mit Fahrzeug-, Datums-, Kategorie- und Archivfilter sowie Säulen-, Linien- und Tortendiagramm
- Automatisch geladene Lovelace-Cards ohne separates `www`-Verzeichnis

## Installation über HACS / Marketplace

**Voraussetzung:** Das GitHub-Repository muss für HACS/Marketplace öffentlich sein.

1. Die Repository-URL `https://github.com/andreas-w2/Autoverwaltung` als **Integration** im Marketplace oder in HACS hinzufügen.
2. **Autodaten** installieren.
3. Unter **Einstellungen → Geräte & Dienste → Integration hinzufügen** die Integration **Autodaten** auswählen.
4. Nach einem Update HomeAssistant bei Bedarf neu starten.

Die Integration bringt ihre JavaScript-Cards selbst mit. Es sind keine separat eingetragenen Dashboard-Ressourcen und kein manuelles Kopieren des `www`-Verzeichnisses erforderlich.

## Installation aus der ZIP-Datei

Das fertige Installations-ZIP liegt unter `dist/autodaten.zip`.

1. Die ZIP-Datei entpacken.
2. Den Ordner `custom_components/autodaten` nach `<config>/custom_components/autodaten` kopieren.
3. HomeAssistant neu starten.
4. Unter **Einstellungen → Geräte & Dienste → Integration hinzufügen** die Integration **Autodaten** auswählen.

Das ZIP enthält die Cards bereits innerhalb von `custom_components/autodaten/www`. Ein zusätzliches `<config>/www/autodaten` ist nicht nötig.

Die SQLite-Datenbank wird als `<config>/.storage/autodaten.sqlite3` angelegt. Ein Neustart oder eine Neukonfiguration löscht die Daten nicht.

## Lovelace-Cards verwenden

Die Integration lädt alle Cards automatisch als JavaScript-Module. Zum Verwenden müssen sie nur noch dem Dashboard hinzugefügt werden, zum Beispiel per YAML:

```yaml
type: custom:autodaten-fahrzeuge-card
```

```yaml
type: custom:autodaten-vorgangecard
```

```yaml
type: custom:autodaten-statistik-card
```

Die Karte **Fahrzeuge** dient der Verwaltung und Auswahl der Fahrzeuge. Die Karte **Vorgänge** enthält das Erfassungsformular, Filter, eine nach Spalten sortierbare Eintragsliste, Bearbeiten über das Stiftsymbol, Kopieren in das Formular, Löschen einzelner oder markierter Vorgänge nach Bestätigung und den CSV-Download. Die Karte **Statistiken** filtert nach Fahrzeug, Zeitraum von/bis, Kategorie und Archivstatus. Säulen- und Tortendiagramm zeigen Betragssummen nach Kategorie, das Liniendiagramm Betragssummen nach Datum; alle Werte werden in EUR angezeigt.

## Daten und Löschverhalten

- Fahrzeuge und Vorgänge bleiben in SQLite erhalten.
- Es gibt keinen automatisierten Löschjob.
- Einzelne Vorgänge können bearbeitet und nach Bestätigung gelöscht werden.
- Mehrere markierte Vorgänge können nach einer Sicherheitsabfrage gemeinsam gelöscht werden.
- Das Kopiersymbol lädt einen Vorgang unverändert in das Formular; erst Speichern erstellt einen neuen Datensatz.
- Das Löschen eines Fahrzeugs ohne Vorgänge entfernt es nach Bestätigung.
- Das Löschen eines Fahrzeugs mit Vorgängen archiviert es nach Bestätigung; die Vorgänge bleiben erhalten.
- Die separate Aktion „Fahrzeug und Vorgänge löschen“ entfernt Fahrzeug und zugehörige Vorgänge nach ausdrücklicher Sicherheitsabfrage endgültig.
- Archivierte Fahrzeuge sind standardmäßig in den Fahrzeug-Dropdowns und in der ungefilterten Vorgangsliste ausgeblendet. Über **Archivierte anzeigen** werden sie einschließlich ihrer Vorgänge sichtbar; sie können über das Formular reaktiviert werden.
- Der CSV-Export berücksichtigt denselben Archivfilter und enthält die Felder in der Reihenfolge Fahrzeug, Datum, KM-Stand, Kategorie, Händler, Vorgang, Betrag (EUR), Liter, Literpreis (EUR), Zusatzinfo.

## Repository-Struktur für HACS / Marketplace

- `hacs.json` enthält die HACS-Metadaten.
- `custom_components/autodaten` enthält die vollständige Integration.
- `custom_components/autodaten/brand` enthält die Icon-Dateien.
- `custom_components/autodaten/www` enthält die Lovelace-Cards.
- Pro Repository wird nur eine Integration verwaltet.

## Tests

Die Tests der SQLite-Schicht verwenden nur die Python-Standardbibliothek:

```bash
python3 -m unittest discover -s tests -v
```

Die JavaScript-Dateien können zusätzlich syntaktisch geprüft werden:

```bash
for file in custom_components/autodaten/www/*.js; do node --check "$file"; done
```

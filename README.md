# Autodaten

Autodaten ist eine HomeAssistant-Integration zur Verwaltung mehrerer Kraftfahrzeuge und ihrer Vorgänge. Die Daten werden lokal in SQLite gespeichert und nicht automatisch gelöscht.

## Enthaltene Funktionen

- Verwaltung mehrerer Fahrzeuge mit allen genannten optionalen Fahrzeugdaten
- Fahrzeug-Dropdown, Anlegen, Bearbeiten, Löschen und Archivieren
- Sicherheitsabfrage vor dem Löschen
- Archivierung statt Löschung, wenn ein Fahrzeug bereits Vorgänge hat
- Erfassung von Datum, KM-Stand, Kategorie, Händler, Vorgang, Betrag und Zusatzinfo
- Datumsvorebelegung mit dem aktuellen lokalen Tag, ohne die Änderung zu verhindern
- Filter nach Fahrzeug und Kategorie
- CSV-Download mit denselben Filtern
- Deutsch und Englisch; die Übersetzungen sind für weitere Sprachen vorbereitet
- Alle Fachfelder sind optional

## Installation aus der ZIP-Datei

Das fertige Installations-ZIP liegt unter `dist/autodaten.zip`.

1. Den Inhalt der ZIP-Datei in das HomeAssistant-Konfigurationsverzeichnis kopieren.
2. `custom_components/autodaten` nach `<config>/custom_components/autodaten` kopieren.
3. `www/autodaten` nach `<config>/www/autodaten` kopieren.
4. HomeAssistant neu starten.
5. Unter **Einstellungen → Geräte & Dienste → Integration hinzufügen** die Integration **Autodaten** auswählen.

Die SQLite-Datenbank wird als `<config>/.storage/autodaten.sqlite3` angelegt. Ein Neustart oder eine Neukonfiguration löscht die Daten nicht.

## Lovelace-Cards einbinden

1. Ein Dashboard im Bearbeitungsmodus öffnen.
2. Unter **Einstellungen des Dashboards → Ressourcen** folgende zwei Ressourcen hinzufügen:
   - `/local/autodaten/autodaten-fahrzeuge-card.js`
   - `/local/autodaten/autodaten-vorgangecard.js`
3. Bei beiden Ressourcen **JavaScript Module** aktivieren.
4. Die Datei `autodaten-common.js` nicht separat als Ressource eintragen; sie wird von beiden Cards importiert.
5. Die Cards über die Card-Auswahl oder per YAML hinzufügen:

```yaml
type: custom:autodaten-fahrzeuge-card
```

```yaml
type: custom:autodaten-vorgangecard
```

Die Karte **Fahrzeuge** dient der Verwaltung und Auswahl der Fahrzeuge. Die Karte **Vorgänge** enthält das Erfassungsformular, die Filter, die Eintragsliste und den CSV-Download.

## Daten und Löschverhalten

- Fahrzeuge und Vorgänge bleiben in SQLite erhalten.
- Es gibt keinen automatisierten Löschjob.
- Das Löschen eines Fahrzeugs ohne Vorgänge entfernt es nach Bestätigung.
- Das Löschen eines Fahrzeugs mit Vorgängen archiviert es nach Bestätigung; die Vorgänge bleiben erhalten.
- Archivierte Fahrzeuge sind im Dropdown mit dem Status **Archiviert** gekennzeichnet und können über das Formular reaktiviert werden.
- Der CSV-Export enthält die Felder in der Reihenfolge Fahrzeug, Datum, KM-Stand, Kategorie, Händler, Vorgang, Betrag, Zusatzinfo.

## Tests

Die Tests der SQLite-Schicht verwenden nur die Python-Standardbibliothek:

```bash
python3 -m unittest discover -s tests -v
```

Die JavaScript-Dateien können zusätzlich syntaktisch geprüft werden:

```bash
for file in www/autodaten/*.js; do node --check "$file"; done
```

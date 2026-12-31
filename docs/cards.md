# Anleitung für die Autodaten-Cards

Die Integration lädt alle drei Cards automatisch als JavaScript-Module. Es sind keine separat eingetragenen Dashboard-Ressourcen erforderlich. Die Cards werden per YAML oder über die Card-Auswahl zum Dashboard hinzugefügt.

## Gemeinsame Konfiguration

Alle drei Cards unterstützen diese optionalen Konfigurationsfelder:

- `title`: individueller Kartentitel
- `background_color`: Hintergrundfarbe als CSS-Farbwert, zum Beispiel `#fff4e5` oder `var(--secondary-background-color)`
- `width`: CSS-Breite, zum Beispiel `100%`, `800px` oder `full`
- `grid_columns`: optionale Spaltenanzahl für die Sections-Ansicht, von `1` bis `12` oder `full`

Ohne Konfiguration werden der jeweilige Standardtitel, der HomeAssistant-Hintergrund und volle Breite verwendet.

### Fahrzeuge

```yaml
type: custom:autodaten-fahrzeuge-card
title: Meine Fahrzeuge
background_color: "#fff4e5"
width: 100%
grid_columns: full
```

### Vorgänge

```yaml
type: custom:autodaten-vorgangecard
title: Fahrzeugvorgänge
background_color: "#e8f4fd"
width: 100%
grid_columns: full
```

### Statistiken

```yaml
type: custom:autodaten-statistik-card
title: Kostenstatistik
background_color: "#f3e8ff"
width: 100%
grid_columns: full
```

Für eine schmalere Darstellung in der Sections-Ansicht kann beispielsweise `grid_columns: 6` verwendet werden. `width` steuert die CSS-Breite in anderen Dashboard-Layouts.

## Fahrzeugverwaltung

- Fahrzeuge können ausgewählt, angelegt und bearbeitet werden.
- Das optionale Feld **Bild-URL** akzeptiert HTTP(S)- und HomeAssistant-relative Bildadressen.
- Alternativ kann ein Bild über **Bild hochladen** ausgewählt werden. Unterstützt werden PNG, JPEG, GIF und WebP bis 2 MB. Das Bild wird als Data-URL in SQLite gespeichert und in der Karte Vorschau angezeigt.
- **Archivierte anzeigen** blendet archivierte Fahrzeuge nur auf ausdrücklichen Wunsch ein.
- Die normale Löschaktion archiviert ein Fahrzeug mit vorhandenen Vorgängen. Ein Fahrzeug ohne Vorgänge wird nach Bestätigung gelöscht.
- Die zusätzliche Aktion **Fahrzeug und Vorgänge löschen** löscht das Fahrzeug und alle zugehörigen Vorgänge endgültig. Auch diese Aktion verlangt eine Sicherheitsabfrage und kann nicht rückgängig gemacht werden.

## Vorgänge

- Der obere Bereich dient zum Anlegen und Bearbeiten von Vorgängen.
- Ein Klick auf das **Stift-Symbol** lädt den ausgewählten Datensatz in das Formular.
- Ein Klick auf das **Kopiersymbol** lädt dieselben Daten in das Formular, ohne den Originaldatensatz zu verändern. **Speichern** erzeugt dadurch einen neuen Vorgang; **Abbrechen** verwirft die Kopie.
- **Abbrechen** beendet den Bearbeitungs- oder Kopiermodus ohne Speichern.
- Jedem Datensatz kann ein Häkchen zur Markierung hinzugefügt werden. Über das Häkchen in der Tabellenüberschrift werden alle sichtbaren Vorgänge markiert.
- Die Zahl der markierten Vorgänge wird über der Liste angezeigt. **Markierte löschen** löscht alle markierten Datensätze nach einer Sicherheitsabfrage in einem Schritt.
- Ein Klick auf das **Papierkorbsymbol** löscht den einzelnen Datensatz nach einer Sicherheitsabfrage.
- Alle Spaltenköpfe sind klickbar und wechseln zwischen aufsteigender und absteigender Sortierung.
- Leere Werte werden bei der Sortierung immer am Ende angezeigt.
- Beträge und Literpreise werden in EUR angezeigt.
- Der CSV-Export berücksichtigt Fahrzeug-, Kategorie- und Archivfilter.

## Statistiken

- Filter nach Fahrzeug, Zeitraum von/bis, Kategorie und Archivstatus
- Auswahl zwischen Säulendiagramm, Liniendiagramm und Tortendiagramm
- Säulen- und Tortendiagramm aggregieren Beträge nach Kategorie
- Das Liniendiagramm aggregiert Beträge nach Datum
- Alle Diagramme werden lokal als SVG dargestellt und benötigen keine externe Bibliothek

## Vollbreite und Sections

Ohne `grid_columns` verwenden die Cards volle Breite, sofern das Dashboard dies unterstützt. Für die Sections-Ansicht kann die Breite über `grid_columns` festgelegt werden:

```yaml
type: custom:autodaten-statistik-card
title: Statistiken
grid_columns: 6
```

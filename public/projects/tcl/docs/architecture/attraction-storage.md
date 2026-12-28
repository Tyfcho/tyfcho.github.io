# Attraction and I/O storage

Factory configuration belongs to its attraction or show. I/O groups are independent resources that slabs reference. A pane is a slab display type, not a separate I/O object.

## Canonical layout

```text
plugins/TrainCartsLogic/
├── config.yml
├── factories/
│   ├── attractions/<AttractionId>/
│   │   ├── factory.yml
│   │   ├── panels/
│   │   │   └── <PanelId>.yml       # slabs, slots, display type and pane settings
│   │   ├── circuits/
│   │   ├── playbooks/
│   │   └── resets/
│   └── shows/<ShowId>/              # same factory-owned structure
├── io-groups/
│   └── <IOGroupId>/
│       ├── <IOId>.yml               # one I/O definition per file
│       └── ...
├── migrations/
└── runtime/
```

## Ownership and model

- A factory owns its panel definitions, slabs, circuits, playbooks and reset rules.
- Factory circuit definitions live in `factories/<type>/<FactoryId>/circuits/`; `factory.yml` stores paths relative to the plugin data folder without the `.yml` suffix.
- Deleting a factory preserves its factory-owned circuit YAML under `circuits/orphaned/<type>/<FactoryId>/`; active runtimes are re-keyed to the standalone paths and stopped runtimes remain stopped. I/O groups remain independent and are never deleted with the factory.
- Legacy circuits referenced by a factory are copied byte-for-byte, parsed again, and checksum-recorded before the factory reference is changed. The old source is then archived under `migrations/legacy-circuits/` for rollback.
- Each slab declares its display type: `PANEL` or `PANE`.
- A `PANE` slab references an independent I/O group. It does not own or duplicate the I/O definitions.
- Every slab has a persisted `visible` flag (default `true` for older files); hiding it affects rendering only, never slot or circuit logic.
- I/O groups live below the global `io-groups/<IOGroupId>/` directory. Each I/O point has its own YAML file.
- Group creation does not require selecting an attraction/show owner.
- If a referenced group is deleted, all affected factories are warned and their slab references remain intact; recreating the group restores its PANE views without rebuilding factory configuration.
- Pane-specific position, orientation, dimensions and rendering settings belong to the slab configuration in the owning panel file.

## Pane compatibility requirement

Changing storage ownership must not reduce current pane behavior. A pane slab retains its own position and orientation, configurable width and height (including current one-decimal precision and minimum dimensions), automatic button layout, backing, button rendering, outlines, labels, lighting, interactions, player-position/center/exact-XYZ movement, orientation and rerender/reload persistence.

## Migration status

The I/O storage phase copies legacy `io.yml` and `groups.yml` into `io-groups/<IOGroupId>/<IOId>.yml` and per-group `_group.yml` markers. Runtime I/O loading and saving use those individual files. The migration writes a SHA-256 manifest at `migrations/issue-71-io.yml`, validates each temporary YAML file by reading every persisted value back, and retains the legacy source files. In addition to source checksums, the manifest records ownership per group and per I/O ID. Canonical edits, moves and deletions remain recorded, so even a later-modified legacy source cannot resurrect a removed point or group.

Factory-referenced legacy circuits are now migrated before circuit runtime discovery. The migration copies the original YAML without rewriting it, validates the destination by parsing it, updates the owning `factory.yml` only after read-back verification, records source/destination/SHA-256/status in `migrations/circuits-v1.yml`, and archives the old source below `migrations/legacy-circuits/`. Unreferenced root circuits remain untouched. Circuit discovery now scans factory-owned `circuits/` resources and excludes non-circuit storage roots such as `io-groups/`, `migrations/` and `runtime/`.

Factory panel data is written to `panels/main.yml`. Before the embedded `panel:` section is removed from active `factory.yml`, the exact original metadata file is retained as `factory.yml.legacy`; the active metadata is then read-back-verified and atomically replaced. Legacy `button-board.yml` is not deleted.

Panel input reset rules are stored in each factory's `resets/panel-input-resets.yml`; the legacy root `panel-input-resets.yml` is retained and checksums/status are recorded in `migrations/panel-input-resets-v1.yml`. Legacy panel resources are recorded in `migrations/panels-v1.yml` with each retained source path and SHA-256 checksum, the validated factory `panels/main.yml` destination and its checksum, and migration status.

Factory-owned PANE slabs render their own instances from every physical I/O definition in the referenced independent group. The group remains the source of membership, channel and functional type; a matching slab slot may customize its label and interaction timing without copying the I/O definition. Multiple slabs (including slabs in different factories) can render the same group independently. The legacy `io-panes.yml` path remains only as a compatibility path for groups not yet represented by a factory PANE slab. A visible PANE slab without its own position may temporarily keep the retained legacy view; hiding it or assigning a factory-owned position transfers ownership and suppresses the legacy renderer. If that unpositioned slab is shown again before migration, the legacy view is restored. Legacy group pane commands redirect to slab-owned commands. Final removal of that fallback is gated on live-server visual and interaction parity. The one-time import decision is recorded in `migrations/pane-layouts-v1.yml`; once a factory layout exists or has been migrated, retained `io-panes.yml` data cannot repopulate or overwrite it on later starts. The ownership marker continues suppressing the legacy renderer even if the PANE slab is later hidden or deleted. Legacy pane rendering is visual-only and never writes its old coordinates back into the new per-point I/O files.

Runtime light recovery intentionally remains plugin-wide in `lights.yml`. Light blocks may be shared by multiple panel and pane owners, so the existing reference-counted ownership model remains global. Its ledger now uses temporary-file write, read-back verification and atomic replacement. A stale entry is not discarded while its world is unavailable; it remains available for a later safe cleanup sweep.

Issue #71 is not complete until live-server pane parity, complete migration-manifest coverage, and Gradle plus staging validation have passed. Keep the PR in draft until those checks are complete.

A failed circuit migration-manifest write rolls back the factory reference and removes only newly created destination copies; the legacy source remains authoritative. Damaged canonical panel YAML is recovered from retained factory rollback data where available, and the damaged file is preserved as `main.yml.corrupt` before repair.

The migration must preserve every existing I/O ID, channel, type, group membership, formula, input condition, output delay, external action, reset target, reset trigger, lifecycle event, position, rotation, dimension and interaction setting. Circuit rollback copies are retained under `migrations/legacy-circuits/`; reset rules retain their root source file; embedded factory panel metadata is retained as `factory.yml.legacy`. Other legacy sources must remain available until their destinations have been validated and a rollback path exists.

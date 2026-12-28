# Data files

The plugin data folder separates factory-owned configuration from independently-owned I/O groups.

```text
plugins/TrainCartsLogic/
├── config.yml
├── factories/
│   ├── attractions/<name>/
│   │   ├── factory.yml
│   │   ├── panels/
│   │   ├── circuits/
│   │   ├── playbooks/
│   │   └── resets/
│   └── shows/<name>/                 # same structure
├── io-groups/
│   └── <IOGroupId>/
│       └── <IOId>.yml                # one I/O point per file
├── migrations/
└── runtime/
```

A panel file owns its slabs, slots and slab display type. A slab can be a regular panel slab or a pane slab. Pane placement, orientation, dimensions and display settings are stored with that slab. The pane references an I/O group; it does not contain a second copy of the I/O definitions.

I/O groups are independent and are stored under `io-groups/<IOGroupId>/`. Creating a group does not require assigning it to an attraction or show.

The I/O storage migration copies legacy `io.yml` and `groups.yml` into the per-group layout and records source checksums plus per-resource ownership in `migrations/issue-71-io.yml`. Runtime I/O reads and writes use the individual I/O files. The legacy files are retained as rollback sources. Per-ID and per-group status records preserve canonical edits, moves and deletions, so even a changed legacy source cannot resurrect removed resources.

The panel resource migration writes `panels/main.yml` and keeps the original embedded factory metadata byte-for-byte as `factory.yml.legacy` before removing its `panel:` section from the active `factory.yml`. Legacy `button-board.yml` is also retained. The active factory metadata is written through a temporary file, read back and atomically replaced.

When a factory is deleted, its factory-owned circuit YAML is moved to `circuits/orphaned/<type>/<FactoryId>/` so the existing command contract that circuits are kept remains true. Running/stopped runtime state is retained during the move.

Factory-referenced legacy circuits are copied into the owning factory's `circuits/` directory before circuit runtime discovery. The original YAML is copied without rewriting, parsed for validation, and recorded with its SHA-256 checksum in `migrations/circuits-v1.yml`. After `factory.yml` is atomically updated and verified, the old source is archived under `migrations/legacy-circuits/`. Unreferenced root circuits are left in place. The circuit scanner excludes `io-groups/`, `migrations/` and `runtime/` so these YAML resources are not mistaken for circuits.

Panel input reset rules are stored in each factory's `resets/panel-input-resets.yml`; their legacy root file is retained and migration checksums/status are recorded in `migrations/panel-input-resets-v1.yml`.

PANE slabs now render as factory-owned instances and can share an independent I/O group without sharing runtime entities. The old `io-panes.yml` reader/writer remains as a compatibility path for groups that have not yet been adopted by a factory slab; once a slab takes ownership, legacy rendering is suppressed and the old group commands redirect operators to slab commands.

Runtime light recovery intentionally remains plugin-wide in `lights.yml`: physical light positions can be shared by panel and pane owners, so a single reference-counted ledger is safer than duplicating positions into individual factories. The ledger is written through a temporary file with read-back verification and atomic replacement. Stale entries for worlds that are not loaded are retained rather than discarded; cleanup waits until a later safe sweep when the world is available.

The remaining issue #71 work is live-server visual/interaction parity, retiring the legacy pane fallback after that parity is confirmed, complete migration-manifest coverage, and the Gradle/staging validation.

See [Attraction and I/O storage](../architecture/attraction-storage.md) for ownership rules, pane compatibility requirements and the migration status.

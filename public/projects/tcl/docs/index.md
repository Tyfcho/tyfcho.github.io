# TrainCartsLogic

**TrainCartsLogic (TCL)** is a Minecraft server plugin for attraction and show-control systems. Build boolean logic, connect shared power channels, operate physical controls and manage attraction panels and operator claims.

<div class="grid cards" markdown>

-   :material-rocket-launch: **Getting started**

    Install TCL, understand the core concepts and set up your first system.

    [Installation and first steps](getting-started.md)

-   :material-state-machine: **Logic circuits**

    Inputs, boolean formulas, conditions, multiple outputs and transition delays.

    [Circuit guide](circuits.md)

-   :material-flash: **Power channels**

    Shared ON/OFF state used by circuits, buttons and panels.

    [Power guide](power.md)

-   :material-gesture-tap-button: **Physical I/O**

    World buttons, modes, orientation and button groups.

    [I/O guide](io.md)

-   :material-view-dashboard: **Factories and panels**

    Attractions, shows, slabs, slots, pulse controls and cooldowns.

    [Factories](factories.md) · [Control panels](panels.md)

-   :material-account-lock: **Claims and operations**

    Safe Zones, operator ownership and automatic release rules.

    [Claims guide](claims.md)

-   :material-state-machine: **Automatic playbooks**

    Sequential AUTO steps, output ownership, entry actions, formulas and timers.

    [Playbook guide](playbooks.md)

-   :material-refresh: **Reset rules and SCADA**

```
/tcl circuit <path> output delay <channel> <on|off> <seconds>
/tcl circuit <path> output delay clear <channel>
```

Values are decimal seconds (`0.5` = 500 ms); `0` is immediate. A new circuit result replaces a pending transition for that output. Outputs are written when a circuit starts, preventing stale output states after restart.

### External actions

```
/tcl circuit <path> action <true|false> add <command>
/tcl circuit <path> action <true|false> remove <index>
/tcl circuit <path> actions
```

External commands are associated with the circuit result becoming true or false. Review configured actions carefully: they execute as server-side commands when the corresponding transition occurs.

## Physical I/O buttons and groups

Standalone buttons are independent world entities with a stable ID, channel, display name, shape, orientation, location and optional group.

```
/tcl io create <id> <channel> <FLAT|STANDING> <orientation>
/tcl io move <id>
/tcl io configure <id> <FLAT|STANDING> <orientation>
/tcl io rename <id> <displayname>
/tcl io mode <id> <single|panel>
/tcl io group <id> <group>
/tcl io list
/tcl io delete <id>
```

The create/move commands use the player's current block position. I/O mode is either `single` (render the button as a standalone world object) or `panel` (make it eligible for factory-panel group membership); it does not select pulse behavior. Orientations are `N`, `NE`, `E`, `SE`, `S`, `SW`, `W` and `NW` (full cardinal names are accepted). `FLAT` lies on the floor; `STANDING` faces the selected direction.

Groups:

```
/tcl group create <id>
/tcl group list
/tcl group delete <id> keep
/tcl group delete <id> delete-buttons
```

Deleting a group with `keep` unassigns its buttons. `delete-buttons` also deletes assigned buttons. Newly created buttons start in `single` mode. Switch them to `panel` mode before assigning them to a factory group: `/tcl io mode <button-id> panel`, then `/tcl io group <button-id> <factory-name>`.

## Factories and attractions

A factory is either an attraction or a show. It owns one control panel, a button group (same name as the factory) and any number of circuits.

```
/tcl factory create <attraction|show> <name>
/tcl factory list
/tcl factory info <name>
/tcl factory delete <name> [confirm]
/tcl factory circuit create <factory> <circuit>
/tcl factory circuit add <factory> <path>
/tcl factory circuit remove <factory> <path>
/tcl factory circuit list <factory>
```

Deleting a factory removes its factory files and panel; its circuits and physical buttons are retained. Detaching a circuit does not delete the circuit.

Typical setup:

```
/tcl factory create attraction coaster1
/tcl factory circuit create coaster1 dispatch
/tcl circuit circuits/coaster1/dispatch input add dispatch_button USER_INPUT
/tcl circuit circuits/coaster1/dispatch input add station_clear SENSOR
/tcl circuit circuits/coaster1/dispatch formula i1 AND i2
/tcl circuit circuits/coaster1/dispatch output add gate_open
/tcl io create dispatch dispatch_button FLAT N
/tcl io mode dispatch panel
/tcl io group dispatch coaster1
```

## Control panels

A factory panel is an in-world board with a title, backing plate and slabs. Slabs contain slots and flow from left to right, wrapping when the configured panel width is reached. The board grows downward with its content and supports all eight orientations.

### Panel commands

```
/tcl panel info <factory>
/tcl panel move <factory> [orientation]
/tcl panel move <factory> <orientation> center
/tcl panel move <factory> <orientation> <x> <y> <z>
/tcl panel orientation <factory> <orientation>
/tcl panel title <factory> <title>
/tcl panel width <factory> <width>
/tcl panel rebuild <factory>
/tcl panel sync <factory>
```

The simple move places the panel at your position. The centered variant aligns the panel's horizontal center to your position. The coordinate variant sets exact world coordinates. Width is between 1.5 and 12 blocks.

### Slabs and slots

```
/tcl panel slab create <factory> <slab> [columns]
/tcl panel slab delete <factory> <slab>
/tcl panel slab columns <factory> <slab> <columns>
/tcl panel slab title <factory> <slab> <title>
/tcl panel slab list <factory>

/tcl panel slot add <factory> <slab> <button|sensor|output> <channel> [label]
/tcl panel slot remove <factory> <slab> <slot>
/tcl panel slot label <factory> <slab> <slot> <label>
/tcl panel slot mode <factory> <slab> <slot> <toggle|pulse> [pulse-seconds] [cooldown-seconds]
```

Slot types:

| Type | Display | Interaction |
| --- | --- | --- |
| `button` | Netherite frame, red/off and lime/on | Clickable; toggles or pulses a channel |
| `sensor` | Light-blue frame, red/off and lime/on | Read-only |
| `output` | Orange frame, red/off and lime/on | Read-only |

Quick-add commands target the default slab:

```
/tcl panel button <factory> <channel> [label]
/tcl panel sensor <factory> <channel> [label]
/tcl panel output <factory> <channel> [label]
```

### Automatic synchronization

`/tcl panel sync <factory>` adds missing automatic slots:

- Circuit `USER_INPUT` inputs become button slots.
- Circuit outputs become output slots.
- Physical buttons assigned to the factory group become button slots.
- Circuit `SENSOR` inputs are deliberately not added automatically; add only the sensors operators need to see.

Automatic slots are reconciled when circuit definitions or group membership change. Manually added slots are retained and are not removed by synchronization.

### Toggle, pulse and cooldown

Panel button slots use `toggle` by default. Use `pulse` to set the channel ON and automatically return it to OFF after the configured pulse duration. An optional cooldown rejects further clicks until it expires. Durations are seconds; supported pulse duration is 0.05–3600 seconds and cooldown is 0–86400 seconds.

Example:

```
/tcl panel slot mode coaster1 controls dispatch_button pulse 0.5 2
```

This sends a half-second pulse and rejects another click for two seconds. To return to a normal toggle, set the mode to `toggle`.

### Lighting and rendering

Panels and physical buttons use invisible light blocks. The default block-light level is 8; configure `light.level` in `config.yml` (0 disables lighting). TCL only replaces air with light blocks, tracks its own placements and removes blocks no longer needed. Panel display entities are recreated from saved factory configuration.

The Claim Button occupies a reserved position in the panel slab layout. It displays `Claim` while unclaimed and the current operator's name and skin while claimed.

## Attraction claims

Claims provide exclusive operation of an attraction. A player must have `tcl.operate` and stand inside the attraction's configured 3D Safe Zone.

### Configure the Safe Zone

Stand at each corner and run:

```
/tcl factory claim-zone pos1 <factory>
/tcl factory claim-zone pos2 <factory>
/tcl factory claim-zone info <factory>
/tcl factory claim-zone clear <factory>
```

The two block positions define an inclusive cuboid in one world; corner order does not matter. An attraction without a Safe Zone cannot be claimed.

### Claim and release

```
/tcl claim <factory>
/tcl unclaim
/tcl unclaim <factory> force
```

Only the claimant can use that attraction's panel. Claims are transient and are not restored after a server restart. A claim is released when the operator leaves the Safe Zone, becomes AFK, disconnects, reaches the inactivity timeout or the plugin shuts down. Successful panel inputs reset the inactivity timer.

Claim settings in `config.yml`:

| Setting | Default | Meaning |
| --- | ---: | --- |
| `claims.button-cooldown` | 3 | Global Claim Button cooldown in seconds, tracked per player |
| `claims.inactivity-timeout` | 300 | Seconds without a successful panel input |
| `claims.afk-timeout` | 60 | Seconds without detected player activity |
| `claims.afk-check-interval` | 5 | Claim validation interval in seconds |

## Panel input reset rules

Reset rules belong to a specific input on a specific factory panel and are stored in `panel-input-resets.yml`. A reset explicitly sets the target input channel to OFF; it never toggles. Multiple rules for one input use OR semantics: any matching rule resets it.

```
/tcl panel input reset add <panel> <input> channel <trigger-channel> <true|false>
/tcl panel input reset add <panel> <input> event <event>
/tcl panel input reset remove <panel> <input>
/tcl panel info <panel>
```

Example:

```
/tcl panel input reset add 4D 4D_Start channel 4D_in_Station false
/tcl panel input reset add 4D 4D_Start channel 4D_StartButton true
/tcl panel input reset add 4D 4D_Start event STATION_EMPTY
```

    [Reset rules](resets.md) · [SCADA](scada.md)

-   :material-book-open-variant: **Reference**

    Permissions, diagnostics and data-file layout.

    [Permissions](permissions.md) · [Diagnostics](diagnostics.md) · [Data files](reference/data-files.md)

</div>

## In-game help

Use the built-in command reference while playing:

```
/tcl help
/tcl help <page>
```

Available pages: `circuits`, `power`, `io`, `panels`, `factories`, `claims`, `playbooks`, `resets`, `scada`, `testing`, `permissions`.

## Project links

- [GitHub repository](https://github.com/Tyfcho/TrainCartsLogic)
- [Open issues](https://github.com/Tyfcho/TrainCartsLogic/issues)
- [Report a bug or request a feature](https://github.com/Tyfcho/TrainCartsLogic/issues/new/choose)

## Compatibility

The current project documentation targets Java 25 and Paper 26.2. Check the release notes and repository before updating a production server.

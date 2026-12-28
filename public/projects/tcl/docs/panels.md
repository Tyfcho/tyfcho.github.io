# Control panels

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

### Playbook blocks and panel slabs

A playbook step (also called a block in the playbook flow) can be linked to an existing slab on the same attraction's factory panel. This is a view/control binding, not a new physical I/O definition. The playbook continues to own the sequence, step transitions and AUTO output safety; the panel only presents state or submits an explicitly permitted operator request.

The intended behaviour is:

- Display a step's configured name and state on a slab: active, waiting, completed, inactive/HAND or faulted.
- Show multiple steps on one slab, or distribute one playbook over multiple slabs. A dedicated slab per step is not required.
- Bind to a stable step identity so step renames or changes to the flow order do not silently change the target.
- Keep status display read-only. A display binding must never write to the channel represented by the block or alter the playbook state itself.
- Allow optional, explicitly configured panel requests (such as acknowledgement or a permitted transition request) only through validated playbook request handling. Requests cannot bypass transition conditions, the AUTO enable gate, claim/HAND override, output ownership or safety interlocks.
- Keep existing circuit/formula logic and existing I/O declarations reusable. Do not define a second set of physical blocks, channels or circuit actions for panel bindings.

Bindings belong to the attraction's panel/slab configuration and reference its attraction-owned playbook. Stale references must be reported rather than silently rebound after a step or playbook is removed.

**Availability:** playbook-step bindings and their special status/request presentation are a planned integration and are not currently exposed by the panel commands below. Existing `button`, `sensor` and `output` slots continue to operate as documented; no playbook binding command is available yet.

### Automatic synchronization

`/tcl panel sync <factory>` adds missing automatic slots:

- Circuit `USER_INPUT` inputs become button slots.
- Circuit outputs become output slots.
- Physical `USER_INPUT` points assigned to the factory group become button slots; physical `SENSOR` points become read-only sensor slots.
- Circuit `SENSOR` inputs are deliberately not added automatically; add only the sensors operators need to see.

Automatic slots are reconciled when circuit definitions or group membership change. A sensor removed from the factory selection is removed only if it is a factory-managed slot. Manually added slots are retained and are not removed by synchronization. See [Factories](factories.md#panel-sensor-selection) for sensor selection commands.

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

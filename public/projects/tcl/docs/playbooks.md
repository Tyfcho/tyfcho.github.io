# Automatic attraction playbooks

Playbooks are stored inside the attraction that owns them:

`factories/attractions/<AttractionId>/playbooks/<id>.yml`

The selected playbook ID is stored in `active-id.txt`. Existing attractions without a selector continue to use `default.yml`.

## Runtime contract

Step 0 is reserved and cannot be configured as an operational step. Its gate is:

`X_Power AND X_Auto AND attraction-unclaimed`

The power and AUTO enable channels must be distinct and are read-only to playbook actions, zero-state mappings and circuits; they cannot be managed outputs.

When the gate is false, the engine stays in step 0. When it becomes true, AUTO atomically claims every channel explicitly managed by the playbook, applies the configured zero-state baseline, and enters step 1. HAND never runs the sequential orchestrator.

Claiming the attraction is a hard HAND override, even when the external `X_Auto` channel remains TRUE. The claim state is included directly in the effective AUTO gate; TCL never writes to the external power/AUTO enable inputs. Claiming, losing either enable channel, or otherwise leaving AUTO aborts the current run. Claim handling synchronously resets the engine, stops its controlled circuits, applies the zero-state baseline and releases AUTO output ownership before returning control to the operator. If safe-state cleanup fails, the engine faults closed and retains its output locks while cleanup is retried; automatic dispatch is not authorized in that state. The next AUTO activation starts a new cycle; no previous step is resumed. If a runtime action fails, the engine applies its safe-state recovery and pauses that playbook while the enable gate remains TRUE; cycle AUTO off and on (or reload the playbook) before retrying, rather than allowing a broken step to restart every tick. A normal transition to step 0 applies the baseline once and starts a fresh cycle on the next tick if the gate remains true.

Step entry actions run once. Transitions are evaluated in the order shown by `/tcl playbook show`; the first satisfied transition wins. A transition can target any existing operational step or step 0, allowing branches and loops.

## Configuration commands

All commands require `tcl.admin`. Replace placeholders with the actual attraction, playbook, channel and circuit names.

- `/tcl playbook create <factory> <id> <power> <auto>`
- `/tcl playbook list <factory>`
- `/tcl playbook select <factory> <id>`
- `/tcl playbook delete <factory> <id>` (inactive playbooks only)
- `/tcl playbook show <factory> <id>`
- `/tcl playbook editor <factory> <id>` (visual flow overview and step inspector)
- `/tcl playbook skiptimer <factory>` (development/testing only; fast-forwards timers on the active step)
- `/tcl playbook step add <factory> <id> <step> <name>`
- `/tcl playbook step rename <factory> <id> <step> <name>`
- `/tcl playbook step remove <factory> <id> <step>`
- `/tcl playbook action channel <factory> <id> <step> <channel> <on|off>`
- `/tcl playbook action pulse <factory> <id> <step> <channel> <milliseconds>` (50–60000 ms)
- `/tcl playbook action circuit <factory> <id> <step> <start|stop> <circuit-path>`
- `/tcl playbook action remove <factory> <id> <step> <index>`
- `/tcl playbook transition channel <factory> <id> <step> <channel> <on|off> <target>`
- `/tcl playbook transition timer <factory> <id> <step> <seconds> <target>`
- `/tcl playbook transition formula <factory> <id> <step> <target> <channels> <formula>`
- `/tcl playbook transition remove <factory> <id> <step> <index>`
- `/tcl playbook transition clear <factory> <id> <step>`
- `/tcl playbook io list <factory> <id>`
- `/tcl playbook io zero <factory> <id> <channel> <on|off>`

Step numbers start at 1. Step 1 is mandatory. A step cannot be removed while another transition targets it. Step 0 is a valid transition target to end a cycle.

### Formula transitions

Formula transitions reuse the circuit formula syntax: `i1`, `i2`, ... with `AND`, `OR`, `NOT` and parentheses. The comma-separated channel list maps aliases by position.

Example: `/tcl playbook transition formula coaster dispatch 2 3 X_In_Station,X_Boarded "i1 AND NOT i2"`

The formula is evaluated against current power-channel states every tick. SENSOR channels are valid inputs. Formula transitions fail closed if a mapped channel is missing or the expression is invalid.

### Timers

Timer durations are configured in seconds and converted to server ticks. The timer begins on entry into the step, not when the playbook was first enabled.

For development testing, `/tcl playbook skiptimer <factory>` advances the active step's timer clock to the longest configured timer on that step. The transition engine still evaluates normally on its next tick: ordered transition priority and non-timer conditions are unchanged. The command does not move the playbook directly to a target step and reports when the current step has no timer.

### Entry actions

Channel SET actions write a channel declared by this factory's I/O group, panel (`BUTTON`/`OUTPUT` slot) or attached-circuit outputs once on step entry. PULSE actions write TRUE once on step entry, then restore that output's explicit zero state after the configured duration (50–60000 ms, rounded up to 50 ms server ticks). Leaving the step early, returning to step 0, losing AUTO enable, claiming the attraction or resetting the runtime cancels any active pulse and restores its zero state. A pulse is never restarted by the per-tick transition evaluation; re-entering the step starts a fresh pulse. Both SET and PULSE targets must be writable outputs declared by this factory and have a configured zero state. Circuit actions start or stop an existing circuit. Playbook-started circuits keep their normal formula engine and receive a narrowly scoped write grant for their configured outputs. Every such output must have a playbook zero state. Unrelated circuits and manual power commands cannot write those channels; two playbook-started circuits cannot concurrently own the same output. On abort or normal return to step 0, circuits controlled by the playbook are stopped before the zero state is applied. Their pre-AUTO runtime state is then restored: circuits that were already running before the playbook action remain running for HAND, while circuits that were initially stopped remain stopped. On an abort, this restoration happens only after AUTO has released its output ownership. During plugin shutdown, playbook cleanup is attempted again after circuit runtimes have had their own shutdown pass, so a transient circuit-monitor cleanup failure gets another chance to complete the safe-state handoff. Circuits that were not directly controlled by an entry action but write to AUTO-managed channels are also re-evaluated after ownership is released, so unchanged formulas can reassert their HAND outputs.

## Block-based dispatch and live track occupancy

> **Target design — not implemented yet.** The current dispatcher still uses the legacy TrainCarts passenger/empty destination configuration described under [Current implementation status](#current-implementation-status). The block model below is the intended replacement tracked in [issue #94](https://github.com/Tyfcho/TrainCartsLogic/issues/94). Do not treat this example schema as accepted configuration syntax.

The new dispatcher must not ask TrainCarts to navigate to a named destination or path node. Instead, the attraction describes its **local track topology** as named logical blocks and the allowed connections between them. TCL observes which train occupies each block and decides whether the next connected block can safely be entered.

### Logical blocks

A logical block is a named, exclusive section of track. It can contain one or more physical rail coordinates. A train may span multiple logical blocks at once; every block touched by any cart in that train remains occupied.

Each block has:

- A stable ID, such as `Station`, `Block_1` or `Holding_Clear`.
- A role: `STATION`, `TRACK` or `HOLDING`.
- One or more world-qualified rail coordinates that belong to it.
- Zero or more explicitly configured outgoing connections to adjacent logical blocks.
- Optional operational flags, such as whether it is an approved clear/holding location.

Passenger state is **not** a block setting. It is derived from the train currently observed in that block. A block can therefore report which train is present and whether that train has passengers without an operator manually marking the block full or empty.

### Example track schema

The following conceptual layout shows a station occupied by an empty train while a loaded train waits in the approach block. A separate clear/holding spur is configured for the empty station train:

<div class="block-dispatch-demo" role="img" aria-label="Animated block dispatch example. An empty train leaves the station for the holding block, then a loaded train moves from Block 1 into the station.">
  <div class="block-demo-heading"><strong>Live block dispatch · example</strong><span class="block-demo-live"><i></i> SIMULATION</span></div>
  <div class="block-demo-board">
    <div class="block-demo-track block-demo-track-horizontal"></div>
    <div class="block-demo-track block-demo-track-vertical"></div>
    <div class="block-demo-track block-demo-track-curve"></div>
    <div class="block-demo-block block-demo-holding"><b>Holding_Clear</b><span>HOLDING · SAFE</span><em>Free</em></div>
    <div class="block-demo-block block-demo-approach"><b>Block_1</b><span>APPROACH</span><em>Train_01 · loaded</em></div>
    <div class="block-demo-block block-demo-station"><b>Station</b><span>STATION</span><em>Train_02 · empty</em></div>
    <div class="block-demo-train block-demo-empty"><span class="demo-wheels"></span><b>TRAIN 02</b><small>EMPTY</small></div>
    <div class="block-demo-train block-demo-loaded"><span class="demo-wheels"></span><b>TRAIN 01</b><small>PASSENGERS</small></div>
    <div class="block-demo-callout block-demo-callout-clear">1 · Empty train clears station</div>
    <div class="block-demo-callout block-demo-callout-enter">2 · Loaded train enters station</div>
  </div>
  <div class="block-demo-footer"><span><i class="demo-dot demo-dot-empty"></i> Empty train</span><span><i class="demo-dot demo-dot-loaded"></i> Loaded train</span><span class="block-demo-cycle">Repeats automatically</span></div>
  <p class="block-demo-note">Illustrative animation only. Real dispatch waits for playbook readiness and fresh, confirmed FREE block observations.</p>
</div>

The moving trains show the order of the two dispatch decisions. The arrows/rails represent explicitly configured adjacent connections, not TrainCarts destination nodes. In this example:

1. TCL observes `Train_02` in `Station` and confirms that it is empty.
2. TCL observes `Train_01` in `Block_1` and confirms that it has passengers.
3. The playbook's readiness and safety conditions must permit dispatch.
4. TCL checks that `Holding_Clear` and the connection to it are configured, observed and free/reservable.
5. Only then may `Train_02` clear the station into `Holding_Clear`.
6. Once the station is observed free, `Train_01` receives priority to enter it, provided the station connection and all required blocks are clear and the playbook is ready.

If the clear spur is occupied, unknown or not configured, TCL must not guess another direction. Dispatch remains blocked and reports the reason.

### Illustrative configuration shape

This is a design example to communicate the data model. It is **not** a working YAML file or a currently supported command:

```yaml
dispatch:
  blocks:
    Station:
      role: STATION
      rail:
        - world: coaster
          x: 120
          y: 64
          z: -30

    Block_1:
      role: TRACK
      rail:
        - world: coaster
          x: 121
          y: 64
          z: -30

    Holding_Clear:
      role: HOLDING
      clear-position: true
      rail:
        - world: coaster
          x: 120
          y: 64
          z: -29

  connections:
    - from: Block_1
      to: Station
      movement: <TrainCarts movement direction>

    - from: Station
      to: Holding_Clear
      movement: <TrainCarts movement direction>
```

The final editor/configuration must validate that physical rail coordinates are not assigned to conflicting logical blocks, connections point to existing blocks, and movement directions are unambiguous. The exact YAML keys and command syntax will be decided during implementation.

### Live occupancy model

For every complete TrainCarts observation, TCL derives:

- The set of logical blocks touched by each train's carts.
- The set of trains currently occupying each logical block.
- Passenger and player-passenger state for each train.
- Whether each train is moving, stopped, observed or temporarily unknown.
- Any active dispatch reservation on a block or connection.

A block should expose one of three states:

| State | Meaning | Dispatch interpretation |
|---|---|---|
| `FREE` | Fresh observation confirms no train occupies it and it is not reserved | May be considered |
| `OCCUPIED` | One or more trains occupy it, or it is reserved | Cannot be entered by another train |
| `UNKNOWN` | Observation is missing, stale or incomplete | Treat as blocked |

A train spanning two logical blocks occupies both. If two trains appear in one block, preserve both occupants and flag the overlap; never hide one by overwriting the first observation. A missing train observation must not silently turn its last-known blocks into FREE.

### Dispatch priority and station clearance

The playbook remains responsible for safety conditions, gate/restraint checks and the readiness signal. The block dispatcher only arbitrates movement that is allowed by those conditions.

1. **Loaded train waiting for the station:** give it priority when the station and its configured approach connection are free and the playbook readiness signal is TRUE.
2. **Empty train blocking the station:** if a loaded train is waiting elsewhere, move the empty station train only through an explicitly configured clear connection to an approved free holding block.
3. **Station occupied by a loaded train:** do not move it as a clearance action. The playbook controls unloading, boarding and the next readiness cycle.
4. **No loaded train waiting:** do not move an empty train merely because it is empty.
5. **Unknown occupancy or ambiguous topology:** pause the affected movement. Never infer that an unobserved block is clear.

A movement must reserve/check the destination block and every block required by the configured connection before TrainCarts receives a launch instruction. Reservations must be atomic against live occupancy and other train reservations. The dispatcher must never remove generic wait or obstruction actions; it may release only a known, centered station hold or an explicitly approved dispatch hold.

After a train enters the next block, TCL observes the new occupancy and evaluates the next movement again. This makes movement incremental and occupancy-driven rather than a one-time destination assignment.

### Operator visibility

The intended status view should show, per logical block:

- Block ID and role.
- `FREE`, `OCCUPIED` or `UNKNOWN`.
- Occupying train names and each train's passenger state.
- Active reservation owner.
- Current dispatch decision and a plain-language reason, such as `station occupied by empty train`, `clear block occupied`, `passenger train waiting` or `playbook not ready`.

A release countdown is valid only when a concrete timer or timed hold determines it. When dispatch is waiting on a sensor, block occupancy or an unknown train position, show the waiting condition instead of inventing an ETA.

## Current implementation status

The current branch still contains the legacy destination-based dispatcher. Its train registration accepts passenger and empty-return TrainCarts path-node names, and the adapter uses TrainCarts route prediction and track reservations. That implementation does not yet provide the logical block topology, per-block occupancy view or station-clear movement described above.

Issue [#94](https://github.com/Tyfcho/TrainCartsLogic/issues/94) tracks the replacement design as a subissue of #75. The existing dispatch implementation and its tests must not be described as proof that block-based dispatch is already available.

## I/O ownership and zero state

`/tcl playbook io list <factory> <id>` shows the factory's physical I/O group, panel slots, and inputs/outputs from its attached circuits. Writable factory-group USER_INPUT points, panel BUTTON/OUTPUT slots and attached-circuit outputs can be assigned a zero state. SENSOR points, panel SENSOR slots and circuit inputs are read-only. Existing factory declarations are reused; the playbook does not require a second physical I/O registration. Multiple declarations mapped to one channel share the same configured value.

Configured zero states are the safe baseline applied in step 0. They are not repeatedly written while an operational step is active. The playbook claims its configured output channels atomically; if another attraction already owns one of them, this playbook waits at step 0. Manual power commands, panel interactions and unrelated circuit writes cannot override an AUTO-owned channel. A circuit started explicitly by that playbook receives a channel-scoped write grant, revoked when the circuit is stopped or AUTO releases ownership.

Switch the attraction to HAND before editing its playbook. Editing is rejected while AUTO owns the outputs or a run is active.

## Panel presentation and block bindings

Playbook steps (sometimes called blocks in the flow editor) can be presented on the attraction's existing factory panel. This is a presentation and operator-interaction layer over the playbook; it does not create a second automation engine, duplicate circuit logic, or register new physical I/O.

The intended binding is attraction-scoped and connects a playbook step to one or more existing panel slabs:

- A slab may display the current step name and runtime state, such as **active**, **waiting**, **completed**, **inactive/HAND**, or **faulted**.
- A single slab may display several steps, and a playbook may be represented across multiple slabs. A step does not need its own slab.
- Bindings refer to the playbook's stable step identity, not its display order alone, so renaming a step or inserting another step does not silently point a panel at a different operation.
- Panel presentation is read-only with respect to playbook execution. The playbook remains the source of truth for step state and transition evaluation.
- An optional panel button may submit an explicitly configured operator request (for example, an acknowledgement or a permitted transition request). It must not write a playbook-managed output directly or bypass the step's transition conditions, AUTO gate, claim override, output ownership, or safety interlocks. Requests are rejected when the playbook is inactive, in HAND, faulted, or not accepting that request.
- Existing circuits and formulas remain responsible for reusable logic and physical I/O. A panel request should enter through an explicitly declared existing input/request channel or a dedicated validated playbook request mapping; it must not introduce a parallel block-specific I/O registry.

Panel bindings are stored with the attraction's panel/slab configuration and reference the attraction-owned playbook. Playbook definitions remain in the attraction's `playbooks/` directory. Deleting a referenced playbook or slab must be validated; stale bindings must be reported and must never be silently rebound to another step.

**Availability:** this describes the agreed integration design. The current implementation has the playbook step editor and ordinary panel channel slots, but does not yet provide playbook-step binding, block-status rendering, or panel-originated playbook requests. No command syntax is documented as available until those operations are implemented.

## Implementation status

The current branch includes the production TrainCarts dispatch adapter and the inventory-based playbook flow/step editor.

The dispatch manager registers trains per attraction with explicit passenger and empty-return path destinations. It reads the per-train occupancy tracker, only considers trains whose attraction currently owns AUTO outputs, and gates passenger departures on the playbook's one-shot readiness channel. Empty trains already moving retain their current route until they stop; stationary empty trains receive their configured return destination.

The TrainCarts adapter expands the native predicted path into an ordered list of world-qualified rail blocks. It rejects unresolved destinations, active pathfinding, loops, incomplete routes and routes beyond its safety bound. The coordinator reserves the complete route against both other reservations and live occupancy before invoking native movement. Reservations are rolled back when movement cannot be started, and progress releases only blocks proven to be behind the train.

The visual editor provides a paginated inventory overview and a step inspector for entry actions and transitions. It is an inventory-based editor, not a freeform drag-and-drop canvas.

## Validation still required

- Run the repository's test/build workflow and resolve any remaining compile or test failures.
- Verify plugin startup, playbook load/save/reload, AUTO/HAND handover, claim/unclaim reset, zero-state restoration and timer skipping on a live Paper/TrainCarts server.
- Verify real station holding behaviour, path prediction across switches, route conflicts, passenger readiness latching, empty-train return and multi-train occupancy on the actual attraction layout.

Until those checks pass, issue #75 should remain open and PR #82 should remain Draft.

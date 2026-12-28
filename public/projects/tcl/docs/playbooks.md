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

## Dispatcher and track reservations

Register each TrainCarts train to exactly one attraction and explicitly configure both path destinations:

- `/tcl dispatch train add <factory> <train> <passenger-destination> <empty-destination> <ready-channel>`
- `/tcl dispatch train remove <factory> <train>`
- `/tcl dispatch train list <factory>`

The two destination values must be TrainCarts path-node names. The manager assigns the passenger destination when a passenger train is ready to depart a holding station, and applies the empty destination when an empty train is stationary. It never rewrites an in-flight train's destination; an empty train already moving completes its current route to the next station before receiving its return destination. The ready channel must be an existing writable output in the active playbook's zero-state mapping with its safe value set to OFF and at least one channel entry action that turns it ON. A later playbook step explicitly turns it ON only after loading/restraint/gate procedures are complete; this prevents a stale TRUE value from launching a train immediately after AUTO starts. After a successful passenger dispatch, the dispatcher latches that train's readiness and will not launch it again until the playbook turns the channel OFF (for example by returning to step 0) and rearms it in a later step. A passenger train waiting at a station is not assigned its next passenger destination or launched until this channel is TRUE, so loading/restraint/gate procedures remain under playbook control. Passenger trains already moving keep their current destination and route. Empty trains can be returned without waiting for passenger readiness. Dispatcher-managed TrainCarts station signs must be configured as holding stations that center and wait for the train, with no native auto-routing or fallback launch direction; otherwise TrainCarts could launch a train independently of the playbook readiness gate. The adapter only clears a wait action at a confirmed station and never clears a generic wait/obstruction action on track. This gives an empty train occupying the track an explicit return station instead of guessing from its last location. If either destination is missing or its path cannot be completely expanded, the dispatcher does not launch the train. Train registration is saved in `factories/attractions/<AttractionId>/dispatch.yml` and is not inferred from train names.

The production TrainCarts adapter uses `TrackWalkingPoint` with TrainCarts' own predicted path, including station/switcher routing, to enumerate every rail block from the train's lead cart to the configured destination. It rejects unresolved routes, pathfinding-in-progress states, loops and paths exceeding the block safety bound. Before launch, the coordinator reserves the entire route against both other reservations and live occupancy. A stationary train is launched using TrainCarts' native member launch action in the first predicted route direction; an already-moving train keeps its native movement and its reservation. Existing non-wait movement actions are not overwritten. Only a centered TrainCarts station-routing wait action may be released to dispatch a train; generic wait and obstruction actions are left untouched.

Only explicitly registered trains are considered. Registration is attraction-scoped. A malformed dispatch file (including a missing `trains` root, unexpected root/entry keys, or non-string route values) or duplicate train registration disables global dispatch until the ambiguity is repaired; the coordinator still checks AUTO output ownership before route planning or movement. The global dispatcher pauses all automatic routes if any registered or retiring train is unobserved or has no trustworthy current rail block; unknown position is never treated as an empty block. `/tcl dispatch train list <factory>` also reports the current global pause reason, including a damaged/duplicate registration or the name of a train whose rail position is unknown.

Train position/passenger sensors are observations only. A TRUE `TCL_TRAIN_<TRAIN>_AT_<WORLD>_<X>_<Y>_<Z>` sensor means a cart currently occupies that rail block; it does not reserve the block for a future movement.

The dispatcher reservation core is available through `TrainCartsLogic#getTrackReservationManager()`. TrainCarts telemetry publishes a complete observed-occupancy snapshot every server tick, using each cart's current rail block from TrainCarts' `RailTrackerMember` and its train name. Multiple observed trains on the same block are retained as a set; a collision/overlap therefore cannot be hidden by whichever train happened to be iterated last. When a train becomes temporarily unobserved (for example during a chunk unload or a failed telemetry read), its last-known occupied blocks remain occupied until a fresh complete observation replaces them. This intentionally prefers a blocked route over treating an unknown train position as free track. The manager keeps this occupancy separate from planned reservations: `isOccupied(block)` / `occupantsOf(block)` report live TrainCarts occupancy, while `isReserved(block)` / `ownerOf(block)` report dispatcher reservations. `occupantOf(block)` returns a name only when exactly one train occupies the block.

It accepts a train identifier and an ordered collection of world-qualified rail-block coordinates. `reserve(train, route)` is atomic: if any requested block is reserved by another train **or currently occupied by another train**, it returns FALSE and preserves the train's previous reservation unchanged. A train may reserve the blocks it currently occupies itself. On success it replaces that train's reservation set, acquiring new blocks before releasing blocks no longer needed. Route order is retained for progress tracking. `releasePassedBlocks(train, currentBlock)` releases only blocks strictly before the train's observed current block; the current block and every block ahead remain reserved. If the current block is not found in the stored route, it releases nothing (fail closed). `release(train)` frees all planned reservations for that train. Both planned reservations and observed occupancy are in-memory and cleared during plugin shutdown.

**Train population memory:** `TrainOccupancyTracker` keeps a per-train runtime record keyed by normalized TrainCarts train name: passenger presence, player-passenger presence, whether the train needs emptying, station classification, last observed rail block, last-seen tick and whether the train was observed in the latest snapshot. A train disappearing from the loaded TrainCarts group collection becomes unobserved but retains its last-known population; it is never silently treated as empty. Only a fresh explicit `hasPassenger() == false` observation clears `needsEmptying`. The corresponding virtual channels retain `HAS_PASSENGERS`, `HAS_PLAYER_PASSENGERS`, `NEEDS_EMPTYING`, `OBSERVED` and `AT_STATION`. Station classification is based on an actual TrainCarts station sign attached to one of the train's currently occupied rail pieces; a merely stopped train is not treated as being at a station. The coordinator reads this tracker rather than trusting transient passenger booleans supplied by a caller.

**Dispatch arbitration core:** `TrainCartsLogic#getTrainDispatchCoordinator()` exposes the AUTO-only arbitration policy. It prioritizes stopped passenger trains at centered stations, then empty trains occupying the track (including routing them to their configured empty destination), then empty trains at stations. A passenger train that is still moving while overlapping a station sign is treated as route maintenance, not as a fresh station departure. Passenger trains already moving between stations are route-reserved at a maintenance priority above optional empty-train repositioning, but are never newly launched mid-track. It checks that the candidate's attraction currently owns AUTO outputs before doing any route lookup (HAND never invokes dispatch adapters), requires the complete ordered route to start at the train's current rail block, reserves the route before invoking the movement adapter, and rolls reservations back if movement cannot be started. Progress updates release only blocks proven to be behind the train. The coordinator deliberately accepts route-planner and movement adapters rather than guessing at TrainCarts track geometry.

**Operational constraint:** dispatcher-managed TrainCarts station signs must be configured as holding stations that center and wait, without native auto-routing or a fallback launch direction. The adapter only releases a confirmed station wait after the complete route has been reserved. Live occupancy remains separate from future-route reservations; every predicted route is checked against both before movement.

### TrainCarts sensor channels

TrainCarts telemetry is exposed as read-only virtual power channels, so the same inputs can be used in circuit formulas and playbook transitions while AUTO orchestration remains separate from HAND logic. The channel snapshot refreshes every server tick.

For a train named `Coaster A`, examples are:

- `TCL_TRAIN_COASTER_A_HAS_PASSENGERS`
- `TCL_TRAIN_COASTER_A_HAS_PLAYER_PASSENGERS`
- `TCL_TRAIN_COASTER_A_MOVING`
- `TCL_TRAIN_COASTER_A_IN_WORLD_<WORLD>`
- `TCL_TRAIN_COASTER_A_AT_<WORLD>_<X>_<Y>_<Z>` (one channel for each rail block occupied by a cart)

Train names and world names are uppercased and non-alphanumeric characters are replaced with underscores. These channels are read-only: they cannot be assigned to physical USER_INPUT buttons, zero-state outputs or playbook channel actions.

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

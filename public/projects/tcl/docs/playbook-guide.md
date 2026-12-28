# Playbook operator guide

This guide is a practical, command-by-command workflow for creating and operating an attraction playbook. It complements the technical reference in [Automatic playbooks](playbooks.md).

> **Important:** examples use fictional attraction, channel, circuit and train names. Replace them with the exact names configured on your server. Test a new playbook with the attraction out of service before allowing guests to use it.

## 1. Understand the operating model

A playbook is the automatic operating sequence for one attraction.

- **HAND:** the operator controls the attraction. The AUTO playbook and automatic dispatcher do not run.
- **AUTO:** the playbook owns its configured output channels and runs its steps.
- **Step 0:** the reserved safe/enable state. The playbook waits here until the attraction is unclaimed and both enable channels are TRUE.
- **Step 1 and higher:** the operational sequence.
- **Return to step 0:** ends the current cycle, applies configured zero states and allows a new cycle to begin if the AUTO gate is still satisfied.

The AUTO gate is:

`X_Power AND X_Auto AND attraction-is-unclaimed`

A claim, loss of either enable channel, or an abort resets the run to step 0. A later AUTO start begins a new cycle; it never resumes an earlier step.

**Before editing:** put the attraction in HAND. Editing is rejected while AUTO owns the outputs or a run is active.

## 2. Prepare the I/O

First identify the channels the sequence needs. Use:

```text
/tcl playbook io list <factory> <playbook>
```

This lists the factory's own I/O: physical points assigned to its I/O group, panel slots, and inputs/outputs from its attached circuits. The playbook reuses these declarations directly; you do not register them a second time as physical I/O. If a physical point is missing, check `/tcl io list` and assign the existing point to the factory group with `/tcl io group <io-id> <factory>`.

Make a short I/O plan before configuring anything:

| Example channel | Direction | Purpose | Safe value |
|---|---|---|---|
| `X_Gates` | Writable output | Gate open/close | OFF |
| `X_Restraints` | Writable output | Restraints open/close | OFF |
| `X_DispatchReady` | Writable output | Permit passenger dispatch | OFF |
| `X_Boarded` | Read-only input | Boarding condition | Not applicable |
| `X_StationClear` | Read-only input | Station/track condition | Not applicable |

The names above are examples only. Use the actual channel names shown by your server.

Writable zero-state targets include factory-group `USER_INPUT` points, panel `BUTTON`/`OUTPUT` slots and attached-circuit outputs. `SENSOR` slots and circuit inputs are read-only and cannot be assigned a zero state. A zero state is the safe baseline restored when the playbook returns to step 0 or aborts.

Every channel written by a direct channel action must be declared by this factory's I/O group, panel or attached-circuit outputs and must have a zero state. Every output of a circuit started by the playbook must also have a zero state. Configure all required zero states before adding actions that write those outputs.

Example:

```text
/tcl playbook io zero <factory> <playbook> X_Gates off
/tcl playbook io zero <factory> <playbook> X_Restraints off
/tcl playbook io zero <factory> <playbook> X_DispatchReady off
```

The power and AUTO enable channels are gate inputs, not playbook-controlled outputs. Do not use them as action or zero-state targets.

## 3. Create and select a playbook

Create a playbook by specifying its ID and the two enable channels:

```text
/tcl playbook create <factory> <id> <power-channel> <auto-channel>
```

Example:

```text
/tcl playbook create coaster main X_Power X_Auto
```

Useful management commands:

```text
/tcl playbook list <factory>
/tcl playbook select <factory> <id>
/tcl playbook show <factory> <id>
/tcl playbook editor <factory> <id>
```

- `list` shows the playbooks belonging to the attraction.
- `select` chooses the active playbook for that attraction.
- `show` prints its configured steps, actions and transitions.
- `editor` opens the inventory-based flow overview and step editor.

### Create a step in the editor

Open the editor and click **Add step**. The editor asks two questions in chat:

1. Enter a positive, unused step number (for example `6`).
2. Enter the step name (for example `Train dispatch`).

The step is saved immediately and the editor reopens. Type `cancel` to abandon the prompt. Step 0 is reserved and cannot be created as an operational step.

### Add actions and transitions visually

Inside a step, click **Add action / transition** and choose the operation type:

- **Channel action:** select writable factory outputs and set each output TRUE or FALSE. Read-only sensors cannot be used as outputs.
- **Pulse action:** switch the channel action from SET to PULSE, select one or more writable outputs and choose a duration (100–5000 ms in the editor). Each output is set TRUE once on step entry and automatically returns to its configured zero state. A pulse is also cancelled when the step is left early or the playbook is reset. A pulse output must have an explicit zero state before it can be saved.
- **Channel transition:** select input channels, choose the required TRUE/FALSE state for each, choose whether **ALL (AND)** or **ANY (OR)** conditions must match, and select the target step.
- **Circuit action:** select an attached circuit. Left-click starts it; right-click stops it.
- **Timer transition:** select a delay preset and its target step.

The editor saves the selected operation directly to the playbook. It displays the resulting action/transition in the step inspector. The command workflow remains available for exact formula expressions and scripted administration.

## 4. Build a simple operating sequence

The following example demonstrates a basic cycle:

1. Open gates and restraints.
2. Wait until boarding is complete.
3. Close gates and restraints.
4. Enable passenger dispatch.
5. Wait for a departure/clear signal.
6. Return to step 0.

Create the steps:

```text
/tcl playbook step add coaster main 1 Prepare
/tcl playbook step add coaster main 2 Boarding
/tcl playbook step add coaster main 3 Secure
/tcl playbook step add coaster main 4 Dispatch
/tcl playbook step add coaster main 5 WaitForClear
```

Add the entry actions:

```text
/tcl playbook action channel coaster main 1 X_Gates on
/tcl playbook action channel coaster main 1 X_Restraints on

/tcl playbook action channel coaster main 3 X_Gates off
/tcl playbook action channel coaster main 3 X_Restraints off

/tcl playbook action pulse coaster main 4 X_DispatchReady 250
```

The pulse command accepts 50–60000 milliseconds. Internally, durations are rounded up to server ticks (50 ms).
```

Configure the transitions:

```text
/tcl playbook transition channel coaster main 2 X_Boarded on 3
/tcl playbook transition channel coaster main 3 X_StationClear on 4
/tcl playbook transition channel coaster main 5 X_Departed on 0
```

In this example, `X_Boarded`, `X_StationClear` and `X_Departed` are illustrative read-only sensor channels. They must exist in your I/O/channel setup and must reflect the actual physical or logical conditions. Do not use an output channel as a substitute for a sensor.

**What happens:**

- On entry to step 1, the gates and restraints are opened once.
- Step 2 waits until `X_Boarded` is ON.
- Step 3 closes the gates and restraints once.
- Step 3 waits for the station-clear condition before continuing.
- Step 4 sets the dispatch-ready output ON; the dispatcher may now dispatch when its route and station checks also pass.
- Step 5 waits for the departure confirmation.
- Transition to step 0 applies the configured zero states, including `X_DispatchReady = OFF`.
- If power and AUTO remain enabled and the attraction is unclaimed, a fresh cycle starts at step 1.

This is a teaching example, not a complete safety procedure. Add all required restraint verification, interlocks, station checks, emergency handling and operator procedures for the actual attraction. A sensor condition must never be treated as proof of a safety condition unless the underlying sensor and circuit design genuinely provide that guarantee.

## 5. Use timers and formulas

### Timer transition

A timer starts when the playbook enters its step. Durations are entered in seconds:

```text
/tcl playbook transition timer <factory> <id> <step> <seconds> <target>
```

Example: after 20 seconds in step 2, continue to step 3:

```text
/tcl playbook transition timer coaster main 2 20 3
```

For development/testing, the active step's timer can be advanced with:

```text
/tcl playbook skiptimer <factory>
```

This advances the timer clock to the longest timer configured on the current step. It does not directly jump to a target step; normal transition evaluation still happens on the next engine tick. The command is intended for development checks, not normal attraction operation.

### Formula transition

Formula transitions use the circuit formula syntax: `i1`, `i2`, and so on, with `AND`, `OR`, `NOT` and parentheses. The comma-separated channel list maps each alias by position.

Syntax:

```text
/tcl playbook transition formula <factory> <id> <step> <target> <channels> <formula>
```

Example: go to step 4 when the station is clear and the boarding-complete signal is no longer active:

```text
/tcl playbook transition formula coaster main 3 4 X_StationClear,X_Boarded "i1 AND NOT i2"
```

The formula is evaluated against current channel states. Missing channels and invalid formulas fail closed. Use read-only sensor channels as formula inputs where appropriate.

### Branches and loops

A transition target can be a later step, an earlier step, or step 0. This allows conditional branches and retry loops. A step can have multiple transitions; their configured order matters, so put the most specific/high-priority condition first. Use `show` or the editor to review the resulting order.

## 6. Use circuits as playbook actions

A playbook can start or stop an existing circuit when entering a step:

```text
/tcl playbook action circuit <factory> <id> <step> <start|stop> <circuit-path>
```

Example:

```text
/tcl playbook action circuit coaster main 1 start coaster/platform-interlocks
/tcl playbook action circuit coaster main 5 stop coaster/platform-interlocks
```

The circuit must exist within the attraction's circuit storage. Every writable output used by a circuit action must be included in the playbook's zero-state mapping. The playbook receives a scoped write permission for that circuit's configured outputs; unrelated circuits and manual controls cannot override AUTO-owned outputs.

The playbook remembers whether a circuit was already running before it took control. On cleanup, the original runtime state is restored. Avoid using the same output in multiple concurrently controlled circuits.

## 7. Block-based train dispatch (target design)

The intended dispatch model is based on live track-block occupancy, not TrainCarts destinations. The attraction defines named logical blocks (for example `Station`, `Block_1` and `Holding_Clear`) and the allowed connections between adjacent blocks. Each logical block maps to one or more physical rail coordinates.

TCL derives occupancy automatically from the carts belonging to each registered train. It also tracks whether each train has passengers, whether it is moving, and whether its position is currently observed. Operators do not manually mark a block as occupied by a loaded or empty train.

### Example

A loaded train is waiting in `Block_1`. An empty train is stopped in `Station`. A separate configured connection leads from the station to an approved clear/holding block:

```text
                           +--------------------+
                           | Holding_Clear      |
                           | FREE               |
                           +---------^----------+
                                     |
                                     | clear connection
                                     |
+--------------------+      +--------+-----------+
| Block_1            | ---> | Station            |
| Train_01           |      | Train_02           |
| PASSENGERS: YES    |      | PASSENGERS: NO     |
+--------------------+      +--------------------+
```

TCL first checks the playbook readiness and safety conditions. If the clear connection and `Holding_Clear` are confirmed free, the empty train can leave the station. When the station is observed free, the loaded train receives priority to enter. If the clear block is occupied or its state is unknown, the empty train stays put; TCL must not guess a direction.

### Rules

- A logical block has an ID, role (`STATION`, `TRACK` or `HOLDING`), physical rail coordinates and explicitly configured outgoing connections.
- A train may occupy multiple logical blocks at once; all remain blocked until its carts have cleared them.
- Passenger presence is a live train property, not a manually configured block property.
- `FREE` requires a fresh observation and no reservation. `OCCUPIED` and `UNKNOWN` both prevent another train entering.
- A loaded train gets priority for a free station when playbook readiness is TRUE.
- An empty train is cleared from the station only when a loaded train is waiting and a configured safe holding connection is available.
- Empty trains are not moved just because they are empty.
- Every movement checks/reserves the required connected blocks against live occupancy and other reservations.
- The playbook remains responsible for restraint, gate, unload/load and other safety conditions. Dispatch cannot bypass it.

The full target design and an illustrative configuration schema are in [Block-based dispatch and live track occupancy](playbooks.md#block-based-dispatch-and-live-track-occupancy).

**Availability:** block-based dispatch is not implemented yet. The current dispatcher still uses the legacy TrainCarts passenger/empty destination registration. The target model is tracked in [issue #94](https://github.com/Tyfcho/TrainCartsLogic/issues/94); do not use the example diagram as current configuration instructions.

## 8. Test and commission safely

Use this sequence when commissioning a new playbook:

1. Keep the attraction out of service and switch it to HAND.
2. Run `/tcl playbook show <factory> <id>` and inspect every step, action and transition.
3. Run `/tcl playbook io list <factory> <id>`; verify every action/circuit output has a zero state and every sensor is read-only.
4. Verify the power and AUTO enable channels are distinct and are not written by any action or circuit.
5. Verify the readiness channel is zero-state OFF and has an explicit ON action in the correct step.
6. For the target block model, verify every logical block's rail mapping, role, outgoing connection and movement direction; verify the station-clear holding block is explicitly configured.
7. Test each sensor and circuit independently in HAND. Confirm that HAND formulas do not start the AUTO dispatcher.
8. Test AUTO with no train movement first. Confirm the gate, step entry actions, transitions, abort and zero-state reset.
9. Test timer transitions and use `skiptimer` only in a controlled development test.
10. Test one train at a time, then block conflicts and multiple trains. Confirm that occupied and UNKNOWN blocks are never treated as free, including when one train spans multiple logical blocks.
11. Test claim/unclaim and loss/restoration of either enable channel. Every restart must begin at step 1 after the gate is satisfied.
12. Restart the server and verify the selected playbook, steps, actions, transitions and train registrations persist.

If a train becomes unobserved or a dispatch configuration is damaged/ambiguous, automatic dispatch pauses rather than guessing that the track is clear. Resolve the underlying TrainCarts/configuration problem before returning the attraction to service.

## 9. Troubleshooting

| Symptom | First checks |
|---|---|
| Playbook stays at step 0 | Confirm both enable channels are TRUE, the attraction is unclaimed, the playbook is selected, and all output ownership is available. |
| Playbook does not advance | Check the current step's transition order, exact channel names, sensor state and formula input mapping. |
| An output action is rejected | Confirm it is writable and has a zero state. Check whether another attraction or circuit owns it. |
| Circuit action cannot start | Confirm the circuit path exists and every circuit output is included in the playbook zero-state mapping. |
| Passenger train does not depart | Check playbook readiness, live train observation, station occupancy, the configured incoming block connection and every block's FREE state. |
| Empty train does not clear the station | Confirm a loaded train is waiting, the empty train is observed, a clear connection and approved holding block are configured, and the complete movement is free/reservable. |
| Dispatcher is globally paused | Run `/tcl dispatch train list <factory>`; repair invalid/duplicate registrations or restore trustworthy train position telemetry. |
| Editing is rejected | Switch the attraction to HAND and ensure no active AUTO run still owns outputs. |

For the full runtime contract, storage details, reservation semantics and implementation constraints, see [Automatic playbooks](playbooks.md).

# Logic circuits

## Logic circuits

### Create and inspect

```
/tcl create circuit <path>
/tcl delete circuit <path>
/tcl list circuits
/tcl circuit <path> info
/tcl circuit <path> status
/tcl circuit <path> debug
/tcl circuit <path> reload
```

Circuit paths are relative to the plugin data directory and may contain folders. Factory-created circuits are stored under `circuits/<factory>/<circuit>`.

### Inputs and formulas

```
/tcl circuit <path> input add <channel> [SENSOR|USER_INPUT]
/tcl circuit <path> input remove <input>
/tcl circuit <path> input type <input> <SENSOR|USER_INPUT>
/tcl circuit <path> formula <formula>
```

Inputs receive generated IDs such as `i1`, `i2`. `SENSOR` reads a channel state. `USER_INPUT` represents a player-operated input. Formula operators are `AND`, `OR`, `NOT` and parentheses. Example:

```
/tcl circuit circuits/coaster1/dispatch input add dispatch_button USER_INPUT
/tcl circuit circuits/coaster1/dispatch input add station_clear SENSOR
/tcl circuit circuits/coaster1/dispatch formula i1 AND i2
```

### TrainCarts telemetry inputs

TrainCarts exposes read-only virtual sensor channels to circuit formulas. They are also available while the attraction is in HAND; reading telemetry never starts the AUTO dispatcher or playbook engine.

For a train named `Coaster A`:

- `TCL_TRAIN_COASTER_A_HAS_PASSENGERS`
- `TCL_TRAIN_COASTER_A_HAS_PLAYER_PASSENGERS`
- `TCL_TRAIN_COASTER_A_MOVING`
- `TCL_TRAIN_COASTER_A_IN_WORLD_<WORLD>`
- `TCL_TRAIN_COASTER_A_AT_<WORLD>_<X>_<Y>_<Z>`

The final form is TRUE for each rail block currently occupied by one of the train's carts. Names are uppercased; non-alphanumeric characters become underscores. These sensors are read-only and cannot be used as circuit outputs or USER_INPUT buttons. Their state refreshes every server tick. A syntactically valid sensor for an unloaded or absent train evaluates FALSE.

### Input click conditions

A click condition is evaluated when a USER_INPUT is pressed. When the expression is false or invalid, the click is ignored and the channel is not changed.

```
/tcl circuit <path> input condition <input> <formula>
/tcl circuit <path> input condition clear <input>
```

Example: `i2 AND NOT i3` allows a dispatch button only when the station-clear input is active and the emergency-stop input is inactive. This property is only available for USER_INPUT inputs.

### Indicator conditions

Indicator conditions are separate from click conditions. They control only the panel lamp: green when true, red when false or invalid. They do not block clicks and do not change channel state. Without an indicator condition, the lamp reflects the actual channel state.

```
/tcl circuit <path> input indicator-condition <input> <formula>
/tcl circuit <path> input indicator-condition clear <input>
```

Indicator conditions can be configured on any circuit input.

### Multiple outputs and transition delays

A circuit can drive multiple output channels. Add each output separately:

```
/tcl circuit <path> output add <channel>
/tcl circuit <path> output remove <channel>
/tcl circuit <path> output set <channel>
/tcl circuit <path> output clear
```

Output delays are configured independently for each output and direction:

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

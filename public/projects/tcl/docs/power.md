# Power channels

A **power channel** is a named shared TRUE/FALSE value. TCL components can read the same channel, so a physical button, circuit and panel all see one shared state rather than keeping separate copies.

## Read and change a channel

```
/tcl power get <channel>
/tcl power set <channel> <true|false|on|off>
/tcl power toggle <channel>
```

- `get` reports the current state.
- `set` explicitly sets the state to ON/TRUE or OFF/FALSE.
- `toggle` changes ON to OFF or OFF to ON.

Example:

```
/tcl power set Ride_Gates true
/tcl power get Ride_Gates
/tcl power toggle Ride_Gates
```

## What can use a channel?

The same channel can be connected to:

- A physical USER_INPUT button.
- A circuit input or output.
- A panel button, sensor or output slot.
- Other TCL systems that read or control power channels.

A channel name is the link between these components. Make channel names descriptive and use the same spelling everywhere.

## Important behaviour

A panel slot does not store its own independent state. It displays the actual channel state. If a circuit or another connected control changes the channel, the panel display updates to reflect that state.

A SENSOR is read-only: it can display a channel but cannot be clicked to change it. A USER_INPUT is intended to be operated by a player.

For circuit formulas and output behaviour, see [Logic circuits](circuits.md). For world buttons, see [Physical I/O](io.md).

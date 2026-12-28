# Factories and attractions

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

## Panel sensor selection

Sensors are not automatically shown merely because they are used by a circuit. Each factory stores an explicit allow-list of read-only sensor channels in its own `factory.yml`. The physical I/O definitions and I/O groups remain independent resources.

```
/tcl factory sensors list <factory>
/tcl factory sensors add <factory> <channel>
/tcl factory sensors remove <factory> <channel>
```

The list command shows available SENSOR inputs from the factory's attached circuits and physical SENSOR points in the factory's own I/O group, and marks which ones are selected. Add only the channels operators need to see. Removing a channel hides its panel slot; it does not delete the I/O point, detach a circuit input, or change circuit logic. Run `/tcl panel sync <factory>` after changing the selection if you want to reconcile all managed panel slots immediately. Selection survives restart.


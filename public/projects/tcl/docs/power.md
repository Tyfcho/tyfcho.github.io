# Power channels

## Power channels

Channels are shared across the plugin and the connected power integration. A channel can be read, explicitly set or toggled:

```
/tcl power get <channel>
/tcl power set <channel> <true|false|on|off>
/tcl power toggle <channel>
```

A channel can be driven by a circuit output, physical button, or panel button. TCL reads the actual channel state for displays; a panel slot does not maintain a separate state.

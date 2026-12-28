# Diagnostics

## Diagnostics

```
/tcl test
/tcl test <input-channel> <output-channel>
```

The read-only health check checks required plugins, circuits, channels, buttons and factory panels. Unloaded chunks are reported as skipped. The end-to-end test additionally uses two channels that are not already used by a circuit, button or panel; it temporarily runs a NOT circuit and, when run as a player, creates and removes a test button and panel. The channels are restored afterwards.

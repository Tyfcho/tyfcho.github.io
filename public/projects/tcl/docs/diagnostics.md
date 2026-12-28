# Diagnostics

TCL provides a read-only health check and an optional end-to-end test.

## Read-only health check

```
/tcl test
```

This checks the required plugin integrations, circuits, channels, physical buttons and factory panels. Resources in unloaded chunks are reported as skipped because TCL cannot inspect them safely while their chunks are unavailable.

Use this first when investigating a startup or configuration problem.

## End-to-end test

```
/tcl test <input-channel> <output-channel>
```

This test temporarily creates and runs a NOT circuit using the two supplied channels. The channels must not already be used by a circuit, button or panel.

When run by a player, TCL also creates and removes a temporary test button and panel. The supplied channel states are restored after the test.

**Run this only with dedicated test channels in a safe test area.** Do not use channels connected to live attraction equipment or safety systems.

## If a check reports a problem

- Confirm required dependencies are installed and enabled.
- Check whether affected world chunks are loaded.
- Inspect the named circuit, channel, button or factory panel.
- Correct the configuration and run the read-only check again.

For command access requirements, see [Permissions](permissions.md).

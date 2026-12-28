# Attraction claims

## Attraction claims

Claims provide exclusive operation of an attraction. A player must have `tcl.operate` and stand inside the attraction's configured 3D Safe Zone.

### Configure the Safe Zone

Stand at each corner and run:

```
/tcl factory claim-zone pos1 <factory>
/tcl factory claim-zone pos2 <factory>
/tcl factory claim-zone info <factory>
/tcl factory claim-zone clear <factory>
```

The two block positions define an inclusive cuboid in one world; corner order does not matter. An attraction without a Safe Zone cannot be claimed.

### Claim and release

```
/tcl claim <factory>
/tcl unclaim
/tcl unclaim <factory> force
```

Only the claimant can use that attraction's panel. A successful claim is also an immediate HAND override: the playbook aborts synchronously, stops its controlled circuits, applies its configured zero-state outputs and releases AUTO output ownership. This happens even if the external `X_Auto` input remains TRUE; TCL does not write to that input. The effective AUTO gate includes `unclaimed`, so a claimed attraction is in HAND until the claim is released and both external enable channels are TRUE. Claims are transient and are not restored after a server restart. A claim is released when the operator leaves the Safe Zone, becomes AFK, disconnects, reaches the inactivity timeout or the plugin shuts down. Successful panel inputs reset the inactivity timer.

Claim settings in `config.yml`:

| Setting | Default | Meaning |
| --- | ---: | --- |
| `claims.button-cooldown` | 3 | Global Claim Button cooldown in seconds, tracked per player |
| `claims.inactivity-timeout` | 300 | Seconds without a successful panel input |
| `claims.afk-timeout` | 60 | Seconds without detected player activity |
| `claims.afk-check-interval` | 5 | Claim validation interval in seconds |

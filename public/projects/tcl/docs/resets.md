# Panel input reset rules

## Panel input reset rules

Reset rules belong to a specific input on a specific factory panel and are stored in `panel-input-resets.yml`. A reset explicitly sets the target input channel to OFF; it never toggles. Multiple rules for one input use OR semantics: any matching rule resets it.

```
/tcl panel input reset add <panel> <input> channel <trigger-channel> <true|false>
/tcl panel input reset add <panel> <input> event <event>
/tcl panel input reset remove <panel> <input>
/tcl panel info <panel>
```

Example:

```
/tcl panel input reset add 4D 4D_Start channel 4D_in_Station false
/tcl panel input reset add 4D 4D_Start channel 4D_StartButton true
/tcl panel input reset add 4D 4D_Start event STATION_EMPTY
```

Supported lifecycle event identifiers are `STATION_EMPTY`, `START_BUTTON_PRESSED` and `TRAIN_DEPARTED`. Internal integrations can publish these through `TrainCartsLogic#publishLifecycleEvent(LifecycleEvent)`. TCL does not currently infer station occupancy or TrainCarts departures automatically; use channel triggers for signals that already represent those states.
